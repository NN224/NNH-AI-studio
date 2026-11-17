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
import { storedLocationToGoogle } from "@/lib/business-dna/stored-location";
import { locationSyncSkipReason } from "@/lib/locations/google-live";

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

/** Every field createSmartDefaultDNA derives from the business type. */
function typeDerivedFields(defaults: DnaDefaults): DnaUpdate {
  return {
    businessType: defaults.businessType,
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
 * Pure decision function for planning DNA updates.
 *
 * Rules:
 * - If customizedAt is set: never overwrite owner-facing voice/policy fields.
 *   Only fill keyServices and/or businessType when they are empty or 'business'.
 *   forceRegenerate also respects customizedAt for voice/policy fields.
 * - If customizedAt is NOT set: if forceRegenerate, or keyServices empty, or
 *   businessType 'business', update with all defaults. Otherwise, when the
 *   categories now give another type, refresh only the type-derived fields.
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

  const needsFullUpdate =
    options.forceRegenerate === true ||
    isKeyServicesEmpty(existing.keyServices) ||
    isBusinessTypeDefault(existing.businessType);

  if (needsFullUpdate) {
    return {
      ...typeDerivedFields(defaults),
      keyServices: defaults.keyServices,
    };
  }

  return existing.businessType !== defaults.businessType
    ? typeDerivedFields(defaults)
    : null;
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
 * - Refreshes the type-derived defaults of a never-customised DNA whose
 *   type no longer matches its Google categories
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
          additionalCategories: locations.additionalCategories,
          phone: locations.phone,
          websiteUrl: locations.websiteUrl,
          address: locations.address,
          regularHours: locations.regularHours,
          pausedAt: locations.pausedAt,
          isLiveOnGoogle: locations.isLiveOnGoogle,
          isDemoAccount: googleAccounts.isDemo,
        })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(eq(locations.id, locationId))
        .limit(1);

      if (result.length === 0) {
        throw new NonRetriableError(`Location not found: ${locationId}`);
      }

      return result[0];
    });

    const skip = locationSyncSkipReason(
      locationData,
      locationData.isDemoAccount,
    );
    if (skip !== null) {
      logger.info(`Location ${locationId} skipped (${skip}); no DNA sync`);
      return { skipped: skip };
    }

    // Step 2: The onboarding choice, used only when no category gives a type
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

    // Pure and deterministic, so safe outside a step on Inngest replays
    const dnaDefaults = createSmartDefaultDNA(
      storedLocationToGoogle(locationData, googleLocationId),
      preferredBusinessType,
    );
    const updatePlan =
      existingDna !== null
        ? planDnaUpdate(existingDna, dnaDefaults, { forceRegenerate })
        : null;

    if (existingDna !== null && updatePlan === null) {
      logger.info(
        `DNA already exists with valid data for location ${locationId}, skipping`,
      );

      // Still dispatch KB sync to ensure KB exists
      await step.sendEvent("dispatch-kb-sync", {
        name: "app/sync.location_kb",
        data: {
          locationId,
          dnaId: existingDna.id,
          googleLocationId,
          accountId,
          forceRegenerate,
        },
      });

      return {
        success: true,
        action: "skipped",
        message: "DNA already exists with valid data",
        dnaId: existingDna.id,
      };
    }

    // Step 4: Create/Update DNA
    const dnaResult = await step.run("create-or-update-dna", async () => {
      if (existingDna !== null && updatePlan !== null) {
        await db
          .update(businessDna)
          .set({ ...updatePlan, updatedAt: new Date() })
          .where(eq(businessDna.id, existingDna.id));

        logger.info(
          `Updated DNA ${existingDna.id} for location ${locationId} (type ${dnaDefaults.businessType})`,
        );
        return { id: existingDna.id, action: "updated" as const };
      }

      const [inserted] = await db
        .insert(businessDna)
        .values({
          locationId,
          ...dnaDefaults,
          contactEmail: null,
          isActive: true,
          version: 1,
        })
        .returning({ id: businessDna.id });

      logger.info(`Created DNA ${inserted.id} for location ${locationId}`);
      return { id: inserted.id, action: "created" as const };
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
