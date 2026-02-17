// lib/inngest/functions/sync-location-dna.ts
import { eq, sql } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import {
  locations,
  businessDna,
  keywords,
  googleAccounts,
  profiles,
} from "@/lib/db/schema";
import {
  createSmartDefaultDNA,
  extractKeywords,
} from "@/lib/business-dna/extractors";
import type { GoogleLocation } from "@/lib/google/api-client";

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
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (result.length === 0) {
        throw new NonRetriableError(`Location not found: ${locationId}`);
      }

      return result[0];
    });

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
        })
        .from(businessDna)
        .where(eq(businessDna.locationId, locationId))
        .limit(1);

      return result.length > 0 ? result[0] : null;
    });

    // Step 3: Determine if we need to create/update DNA
    const hasExistingDna = existingDna !== undefined && existingDna !== null;
    const needsCreate = !hasExistingDna;
    const needsUpdate =
      hasExistingDna &&
      (forceRegenerate === true ||
        existingDna!.keyServices === null ||
        (Array.isArray(existingDna!.keyServices) &&
          existingDna!.keyServices.length === 0) ||
        existingDna!.businessType === "business");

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
        // Update existing DNA
        await db
          .update(businessDna)
          .set({
            businessType: dnaDefaults.businessType,
            keyServices: dnaDefaults.keyServices,
            voiceTone: dnaDefaults.voiceTone,
            languageStyle: dnaDefaults.languageStyle,
            useEmojis: dnaDefaults.useEmojis,
            signature: dnaDefaults.signature,
            refundPolicy: dnaDefaults.refundPolicy,
            bookingPolicy: dnaDefaults.bookingPolicy,
            neverMention: dnaDefaults.neverMention,
            allowDiscountOffers: dnaDefaults.allowDiscountOffers,
            updatedAt: new Date(),
          })
          .where(eq(businessDna.id, existingDna.id));

        logger.info(`Updated DNA ${existingDna.id} for location ${locationId}`);
        return { id: existingDna.id, action: "updated" as const };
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

    // Step 5: Create keywords for Rank Tracker (only for new DNA)
    let keywordsCreated = 0;
    if (dnaResult.action === "created") {
      keywordsCreated = await step.run("create-keywords", async () => {
        // Check if keywords already exist for this location
        const existingKeywords = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(keywords)
          .where(eq(keywords.locationId, locationId));

        if ((existingKeywords[0]?.count || 0) > 0) {
          logger.info(
            `Keywords already exist for location ${locationId}, skipping`,
          );
          return 0;
        }

        // Extract keywords from location data
        const keywordTerms = extractKeywords(
          locationData.locationName,
          locationData.locationName,
          locationData.primaryCategory,
          locationData.address as {
            locality?: string | null;
            administrativeArea?: string | null;
          } | null,
        );

        if (keywordTerms.length === 0) {
          return 0;
        }

        await db.insert(keywords).values(
          keywordTerms.map((term) => ({
            locationId,
            term,
            isActive: true,
          })),
        );

        logger.info(
          `Created ${keywordTerms.length} keywords for location ${locationId}`,
        );
        return keywordTerms.length;
      });
    }

    // Step 6: Dispatch KB sync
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
      keywordsCreated,
    };
  },
);
