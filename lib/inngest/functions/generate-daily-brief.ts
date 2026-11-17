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
import { eq, and, lt, isNull } from "drizzle-orm";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { getEntitlementsForProfile } from "@/app/data/subscription";
import { generateDailyBrief as generateDailyBriefService } from "@/lib/services/daily-brief-service";
import { isWeeklyBriefDay } from "@/lib/services/brief-schedule";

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

interface EligibleLocation extends LocationWithDna {
  maxDrafts: number;
  countDraftsAsReplies: boolean;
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
    // Paused accounts, paused or not-live locations and dead Google links get no brief: nobody would see it.
    .where(
      and(
        eq(profiles.isDeleted, false),
        eq(profiles.isSuspended, false),
        isNull(profiles.syncPausedAt),
        isNull(locations.pausedAt),
        eq(locations.isLiveOnGoogle, true),
        eq(googleAccounts.status, "connected"),
        eq(googleAccounts.isDemo, false),
      ),
    );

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
 * Filter locations whose owners are entitled to daily brief (daily) or
 * weekly brief (every Monday in Asia/Dubai).
 *
 * Configures per-location:
 * - maxDrafts: quotas.briefDraftsPerRun, capped by remaining aiRepliesPerMonth for weekly brief
 *   (if remaining is 0, maxDrafts is 0 and logged, but 1 post suggestion is still allowed)
 * - countDraftsAsReplies: true for weekly brief (free) so drafts consume monthly reply quota
 */
async function getEligibleLocations(
  candidates: LocationWithDna[],
  now: Date = new Date(),
): Promise<EligibleLocation[]> {
  const profilePlans = new Map<
    string,
    {
      eligible: boolean;
      maxDrafts: number;
      countDraftsAsReplies: boolean;
    } | null
  >();
  const isWeekly = isWeeklyBriefDay(now);
  const eligibleLocations: EligibleLocation[] = [];

  for (const location of candidates) {
    let plan = profilePlans.get(location.profileId);
    if (plan === undefined) {
      const entitlements = await getEntitlementsForProfile(location.profileId);

      if (entitlements.features.dailyBrief) {
        plan = {
          eligible: true,
          maxDrafts: entitlements.quotas.briefDraftsPerRun,
          countDraftsAsReplies: false,
        };
      } else if (entitlements.features.weeklyBrief && isWeekly) {
        const allowedDrafts = entitlements.quotas.briefDraftsPerRun;
        const remaining = entitlements.remaining.aiRepliesPerMonth;

        if (remaining <= 0) {
          logInfo(
            `[Daily Brief] Profile ${location.profileId} has 0 remaining AI replies. Skipping drafts for location ${location.id}, generating post suggestion only.`,
          );
        }

        plan = {
          eligible: true,
          maxDrafts: Math.max(0, Math.min(allowedDrafts, remaining)),
          countDraftsAsReplies: true,
        };
      } else {
        plan = null;
      }

      profilePlans.set(location.profileId, plan);
    }

    if (plan !== null) {
      eligibleLocations.push({
        ...location,
        maxDrafts: plan.maxDrafts,
        countDraftsAsReplies: plan.countDraftsAsReplies,
      });
    }
  }

  return eligibleLocations;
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

    // Step 1: Get all active locations entitled to daily or weekly brief
    const activeLocations = await step.run("get-active-locations", async () => {
      return getEligibleLocations(await getActiveLocations(), new Date());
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
            maxDrafts: location.maxDrafts,
            countDraftsAsReplies: location.countDraftsAsReplies,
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
