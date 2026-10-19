/**
 * NNH AI Studio - Daily Brief Generator
 *
 * Automated function that runs every morning to:
 * 1. Find active locations whose owners are entitled to Daily Brief
 * 2. Expire stale suggested posts (>14 days old)
 * 3. Call daily brief service to generate AI drafts and post suggestions
 */

import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import {
  locations,
  suggestedPosts,
  businessDna,
  profiles,
  googleAccounts,
} from "@/lib/db/schema";
import { eq, and, lt } from "drizzle-orm";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { getEntitlementsForProfile } from "@/app/data/subscription";
import { generateDailyBrief as generateDailyBriefService } from "@/lib/services/daily-brief-service";

// ============================================================================
// Types
// ============================================================================

interface LocationWithDna {
  id: string;
  locationName: string;
  googleLocationId: string;
  accountId: string;
  profileId: string;
  averageRating: string | null;
  totalReviewCount: number | null;
  dna: {
    id: string;
    voiceTone: string;
    languageStyle: string;
    useEmojis: boolean;
    businessType: string;
    keyServices: string[];
  } | null;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get all active locations with their Business DNA
 */
async function getActiveLocations(): Promise<LocationWithDna[]> {
  const results = await db
    .select({
      id: locations.id,
      locationName: locations.locationName,
      googleLocationId: locations.googleLocationId,
      accountId: locations.accountId,
      profileId: googleAccounts.profileId,
      averageRating: locations.averageRating,
      totalReviewCount: locations.totalReviewCount,
      dnaId: businessDna.id,
      voiceTone: businessDna.voiceTone,
      languageStyle: businessDna.languageStyle,
      useEmojis: businessDna.useEmojis,
      businessType: businessDna.businessType,
      keyServices: businessDna.keyServices,
    })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
    .leftJoin(businessDna, eq(locations.id, businessDna.locationId))
    .where(and(eq(profiles.isDeleted, false), eq(profiles.isSuspended, false)));

  return results.map((r) => ({
    id: r.id,
    locationName: r.locationName,
    googleLocationId: r.googleLocationId,
    accountId: r.accountId,
    profileId: r.profileId,
    averageRating: r.averageRating,
    totalReviewCount: r.totalReviewCount,
    dna:
      r.dnaId !== undefined && r.dnaId !== null && r.dnaId !== ""
        ? {
            id: r.dnaId,
            voiceTone: r.voiceTone ?? "friendly",
            languageStyle: r.languageStyle ?? "modern",
            useEmojis: r.useEmojis ?? true,
            businessType: r.businessType ?? "business",
            keyServices: Array.isArray(r.keyServices)
              ? (r.keyServices as string[])
              : [],
          }
        : null,
  }));
}

/**
 * Keep only locations whose owner's plan includes the daily brief.
 * Entitlements are fetched once per profile.
 */
async function filterDailyBriefLocations(
  candidates: LocationWithDna[],
): Promise<LocationWithDna[]> {
  const allowedByProfile = new Map<string, boolean>();

  for (const location of candidates) {
    if (!allowedByProfile.has(location.profileId)) {
      const entitlements = await getEntitlementsForProfile(location.profileId);
      allowedByProfile.set(
        location.profileId,
        entitlements.features.dailyBrief,
      );
    }
  }

  return candidates.filter(
    (location) => allowedByProfile.get(location.profileId) === true,
  );
}

// ============================================================================
// Main Inngest Function
// ============================================================================

export const generateDailyBrief = inngest.createFunction(
  {
    id: "generate-daily-brief",
    name: "Generate Daily Brief (Review Drafts & Post Suggestions)",
    concurrency: {
      limit: 5, // Process 5 locations at a time
    },
  },
  { cron: "0 3 * * *" }, // Daily at 7 AM Dubai time (UTC+4)
  async ({ step }) => {
    logWarn("🌅 [Daily Brief] Starting generation...");

    // Step 1: Get all active locations entitled to daily brief
    const activeLocations = await step.run("get-active-locations", async () => {
      return filterDailyBriefLocations(await getActiveLocations());
    });

    // Step 2: Expire stale pending suggested posts older than 14 days
    await step.run("expire-stale-suggestions", async () => {
      const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
      await db
        .update(suggestedPosts)
        .set({
          status: "rejected",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(suggestedPosts.status, "pending"),
            lt(suggestedPosts.createdAt, fourteenDaysAgo),
          ),
        );
    });

    // Step 3: Process each location via the daily brief service
    const results = await step.run("process-locations", async () => {
      const stats = {
        locationsProcessed: 0,
        draftsCreated: 0,
        postsCreated: 0,
        errors: 0,
      };

      for (const location of activeLocations) {
        try {
          const result = await generateDailyBriefService({
            locationId: location.id,
            userId: location.profileId,
          });

          if (result.success && result.data) {
            stats.draftsCreated += result.data.draftsCreated;
            stats.postsCreated += result.data.postsCreated;
            stats.locationsProcessed++;
          } else {
            stats.errors++;
          }
        } catch (error) {
          logError(
            `❌ [Daily Brief] Error processing location ${location.id}:`,
            error,
          );
          stats.errors++;
        }
      }

      return stats;
    });

    logInfo("✅ [Daily Brief] Generation complete", { results });

    return {
      success: true,
      stats: results,
    };
  },
);
