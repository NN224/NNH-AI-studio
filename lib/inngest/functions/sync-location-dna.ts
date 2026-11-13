// lib/inngest/functions/sync-location-dna.ts
import { eq } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import {
  locations,
  businessDna,
  googleAccounts,
  profiles,
} from "@/lib/db/schema";
import { createSmartDefaultDNA } from "@/lib/business-dna/extractors";
import { locationSyncSkipReason } from "@/lib/locations/google-live";
import type { GoogleLocation } from "@/lib/google/api-client";

export interface ExistingDnaRecord {
  id?: string;
  customizedAt?: Date | string | null;
  businessType?: string | null;
  keyServices?: string[] | null;
  voiceTone?: string | null;
  languageStyle?: string | null;
  useEmojis?: boolean | null;
  signature?: string | null;
  refundPolicy?: string | null;
  bookingPolicy?: string | null;
  neverMention?: string[] | null;
  allowDiscountOffers?: boolean | null;
}

export interface DnaDefaults {
  businessType: string;
  keyServices: string[];
  voiceTone: string;
  languageStyle: string;
  useEmojis: boolean;
  signature: string;
  refundPolicy: string;
  bookingPolicy: string;
  neverMention: string[];
  allowDiscountOffers: boolean;
  contactPhone?: string | null;
  knowledgeBase?: string | null;
}

type DnaUpdate = Partial<{
  businessType: string;
  keyServices: string[];
  voiceTone: "formal" | "casual" | "friendly" | "witty" | "empathetic";
  languageStyle: "modern" | "traditional" | "direct";
  useEmojis: boolean;
  signature: string;
  refundPolicy: string;
  bookingPolicy: string;
  neverMention: string[];
  allowDiscountOffers: boolean;
}>;

export function isKeyServicesEmpty(keyServices: unknown): boolean {
  return (
    keyServices === null ||
    keyServices === undefined ||
    !Array.isArray(keyServices) ||
    keyServices.length === 0
  );
}

export function isBusinessTypeDefault(businessType: unknown): boolean {
  if (typeof businessType !== "string") return true;
  const trimmed = businessType.trim();
  return trimmed === "" || trimmed.toLowerCase() === "business";
}

/**
 * Pure decision function for planning DNA updates.
 *
 * Rules:
 * - If customizedAt is set: never overwrite owner-facing voice/policy fields.
 *   Only fill keyServices and/or businessType when they are empty or 'business'.
 *   forceRegenerate also respects customizedAt for voice/policy fields.
 * - If customizedAt is NOT set: keep current behaviour (if forceRegenerate, or
 *   keyServices empty, or businessType 'business', update with all defaults).
 */
export function planDnaUpdate(
  existing: ExistingDnaRecord,
  defaults: DnaDefaults,
  options: { forceRegenerate?: boolean } = {},
): DnaUpdate | null {
  const isCustomized =
    existing.customizedAt !== null && existing.customizedAt !== undefined;

  if (isCustomized) {
    const update: DnaUpdate = {};
    let hasChanges = false;

    if (isBusinessTypeDefault(existing.businessType)) {
      update.businessType = defaults.businessType;
      hasChanges = true;
    }

    if (isKeyServicesEmpty(existing.keyServices)) {
      update.keyServices = defaults.keyServices;
      hasChanges = true;
    }

    return hasChanges ? update : null;
  }

  // Not customized: current behaviour
  const needsUpdate =
    options.forceRegenerate === true ||
    isKeyServicesEmpty(existing.keyServices) ||
    isBusinessTypeDefault(existing.businessType);

  if (!needsUpdate) {
    return null;
  }

  return {
    businessType: defaults.businessType,
    keyServices: defaults.keyServices,
    voiceTone: defaults.voiceTone as DnaUpdate["voiceTone"],
    languageStyle: defaults.languageStyle as DnaUpdate["languageStyle"],
    useEmojis: defaults.useEmojis,
    signature: defaults.signature,
    refundPolicy: defaults.refundPolicy,
    bookingPolicy: defaults.bookingPolicy,
    neverMention: defaults.neverMention,
    allowDiscountOffers: defaults.allowDiscountOffers,
  };
}

/**
 * Location DNA Sync Function
 *
 * Triggered by: `app/sync.location_dna`
 * Purpose: Creates or updates Business DNA settings for a location
 *
 * This is an independent sync that:
 * - Creates DNA if it doesn't exist
 * - Updates DNA if it exists but has empty/default values
 * - Can force regenerate with forceRegenerate flag
 *
 * After DNA is created/updated, it dispatches KB sync event
 */
export const syncLocationDna = inngest.createFunction(
  {
    id: "sync-location-dna",
    name: "Sync Business DNA for Location",
    retries: 3,
    concurrency: [
      {
        limit: 5,
        key: "event.data.accountId",
      },
    ],
  },
  { event: "app/sync.location_dna" },
  async ({ event, step, logger }) => {
    const { locationId, googleLocationId, accountId, forceRegenerate } =
      event.data;

    logger.info(`Starting DNA sync for location: ${locationId}`);

    // Step 1: Fetch location data from database
    const locationData = await step.run("fetch-location-data", async () => {
      const result = await db
        .select({
          id: locations.id,
          locationName: locations.locationName,
          primaryCategory: locations.primaryCategory,
          primaryCategoryId: locations.primaryCategoryId,
          phone: locations.phone,
          websiteUrl: locations.websiteUrl,
          address: locations.address,
          regularHours: locations.regularHours,
          pausedAt: locations.pausedAt,
          isLiveOnGoogle: locations.isLiveOnGoogle,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (result.length === 0) {
        throw new NonRetriableError(`Location not found: ${locationId}`);
      }

      return result[0];
    });

    const skip = locationSyncSkipReason(locationData);
    if (skip !== null) {
      logger.info(`Location ${locationId} skipped (${skip}); no DNA sync`);
      return { skipped: skip };
    }

    // Step 2: Get user's preferred business type (from onboarding)
    const preferredBusinessType = await step.run(
      "get-preferred-business-type",
      async () => {
        // Get the profile ID through location -> google_account -> profile
        const result = await db
          .select({
            preferredBusinessType: profiles.preferredBusinessType,
          })
          .from(locations)
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
          .where(eq(locations.id, locationId))
          .limit(1);

        return result[0]?.preferredBusinessType ?? null;
      },
    );

    logger.info(
      `User preferred business type: ${preferredBusinessType !== undefined && preferredBusinessType !== null && preferredBusinessType !== "" ? preferredBusinessType : "not set"}`,
    );

    // Step 3: Check existing DNA
    const existingDna = await step.run("check-existing-dna", async () => {
      const result = await db
        .select({
          id: businessDna.id,
          keyServices: businessDna.keyServices,
          businessType: businessDna.businessType,
          customizedAt: businessDna.customizedAt,
        })
        .from(businessDna)
        .where(eq(businessDna.locationId, locationId))
        .limit(1);

      return result.length > 0 ? result[0] : null;
    });

    // Step 3: Determine if we need to create/update DNA
    const hasExistingDna = existingDna !== undefined && existingDna !== null;
    const isCustomized =
      hasExistingDna &&
      existingDna.customizedAt !== null &&
      existingDna.customizedAt !== undefined;
    const needsCreate = !hasExistingDna;
    const needsUpdate =
      hasExistingDna &&
      (isCustomized
        ? isKeyServicesEmpty(existingDna.keyServices) ||
          isBusinessTypeDefault(existingDna.businessType)
        : forceRegenerate === true ||
          isKeyServicesEmpty(existingDna.keyServices) ||
          isBusinessTypeDefault(existingDna.businessType));

    if (!needsCreate && !needsUpdate) {
      logger.info(
        `DNA already exists with valid data for location ${locationId}, skipping`,
      );

      // Still dispatch KB sync to ensure KB exists
      await step.sendEvent("dispatch-kb-sync", {
        name: "app/sync.location_kb",
        data: {
          locationId,
          dnaId: existingDna!.id,
          googleLocationId,
          accountId,
          forceRegenerate,
        },
      });

      return {
        success: true,
        action: "skipped",
        message: "DNA already exists with valid data",
        dnaId: existingDna!.id,
      };
    }

    // Step 4: Create/Update DNA
    const dnaResult = await step.run("create-or-update-dna", async () => {
      // Build GoogleLocation data from stored location
      // Use category ID for matching (e.g., "night_club" instead of localized names)
      const pid = locationData.primaryCategoryId;
      const pc = locationData.primaryCategory;
      const categoryForMatching =
        (pid !== undefined && pid !== null && pid !== ""
          ? pid.replace("gcid:", "")
          : null) ??
        pc ??
        null;

      const googleData: GoogleLocation = {
        name: googleLocationId,
        title: locationData.locationName,
        storefrontAddress:
          locationData.address as GoogleLocation["storefrontAddress"],
        categories:
          categoryForMatching !== null && categoryForMatching !== ""
            ? {
                primaryCategory: {
                  displayName: categoryForMatching,
                  name: locationData.primaryCategoryId ?? null,
                },
              }
            : null,
        phoneNumbers:
          locationData.phone !== undefined &&
          locationData.phone !== null &&
          locationData.phone !== ""
            ? {
                primaryPhone: locationData.phone,
              }
            : null,
        websiteUri: locationData.websiteUrl,
        regularHours:
          locationData.regularHours as GoogleLocation["regularHours"],
      };

      // Pass user's preferred business type to customize DNA settings
      const dnaDefaults = createSmartDefaultDNA(
        googleData,
        preferredBusinessType,
      );

      if (needsUpdate === true && hasExistingDna && existingDna !== null) {
        // Plan partial or full update respecting customizedAt
        const updatePlan = planDnaUpdate(existingDna, dnaDefaults, {
          forceRegenerate,
        });

        if (updatePlan !== null && Object.keys(updatePlan).length > 0) {
          await db
            .update(businessDna)
            .set({
              ...updatePlan,
              updatedAt: new Date(),
            })
            .where(eq(businessDna.id, existingDna.id));

          logger.info(
            `Updated DNA ${existingDna.id} for location ${locationId}`,
          );
          return { id: existingDna.id, action: "updated" as const };
        }

        logger.info(
          `No fields to update for DNA ${existingDna.id} for location ${locationId}`,
        );
        return { id: existingDna.id, action: "skipped" as const };
      } else {
        // Insert new DNA
        const [inserted] = await db
          .insert(businessDna)
          .values({
            locationId,
            voiceTone: dnaDefaults.voiceTone,
            languageStyle: dnaDefaults.languageStyle,
            useEmojis: dnaDefaults.useEmojis,
            signature: dnaDefaults.signature,
            businessType: dnaDefaults.businessType,
            keyServices: dnaDefaults.keyServices,
            contactPhone: dnaDefaults.contactPhone,
            contactEmail: null,
            knowledgeBase: dnaDefaults.knowledgeBase,
            refundPolicy: dnaDefaults.refundPolicy,
            bookingPolicy: dnaDefaults.bookingPolicy,
            neverMention: dnaDefaults.neverMention,
            allowDiscountOffers: dnaDefaults.allowDiscountOffers,
            isActive: true,
            version: 1,
          })
          .returning({ id: businessDna.id });

        logger.info(`Created DNA ${inserted.id} for location ${locationId}`);
        return { id: inserted.id, action: "created" as const };
      }
    });

    // Step 5: Dispatch KB sync
    await step.sendEvent("dispatch-kb-sync", {
      name: "app/sync.location_kb",
      data: {
        locationId,
        dnaId: dnaResult.id,
        googleLocationId,
        accountId,
        forceRegenerate,
      },
    });

    logger.info(`Dispatched KB sync for DNA ${dnaResult.id}`);

    return {
      success: true,
      action: dnaResult.action,
      message: `DNA ${dnaResult.action} successfully`,
      dnaId: dnaResult.id,
    };
  },
);
