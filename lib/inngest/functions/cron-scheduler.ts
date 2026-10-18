// lib/inngest/functions/cron-scheduler.ts
import { eq, inArray } from "drizzle-orm";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, profiles } from "@/lib/db/schema";
import { normalizePlan } from "@/lib/config/subscription-plans";

/** Free plans sync daily; this is the UTC hour their run is dispatched. */
const FREE_PLAN_SYNC_UTC_HOUR = 3;

interface DueUsers {
  userIds: string[];
  skippedFreeDaily: number;
}

/**
 * Drop free-plan profiles unless this is the daily free-sync hour.
 * Paid profiles are always due. One query for all tiers.
 */
async function selectUsersDueForSync(
  profileIds: string[],
  now: Date,
): Promise<DueUsers> {
  if (
    profileIds.length === 0 ||
    now.getUTCHours() === FREE_PLAN_SYNC_UTC_HOUR
  ) {
    return { userIds: profileIds, skippedFreeDaily: 0 };
  }

  const rows = await db
    .select({ id: profiles.id, tier: profiles.subscriptionTier })
    .from(profiles)
    .where(inArray(profiles.id, profileIds));
  const tierById = new Map(rows.map((row) => [row.id, row.tier]));

  const userIds = profileIds.filter(
    (id) => normalizePlan(tierById.get(id)) !== "free",
  );
  return { userIds, skippedFreeDaily: profileIds.length - userIds.length };
}

/**
 * CRON Scheduler - Automated User-Level Sync Orchestrator
 *
 * This function is the entry point for automated sync process.
 * It runs every hour and dispatches user-level sync events for all active users.
 *
 * Architecture Flow:
 * ┌──────────────────────────────────────────────────────────┐
 * │              CRON Scheduler (Every Hour)                 │
 * │              Triggers: app/sync.all                      │
 * └────────────────────┬─────────────────────────────────────┘
 *                      │
 *                      │ Batched fan-out to active users
 *                      ▼
 * ┌──────────────────────────────────────────────────────────┐
 * │        Sync Orchestrator (N users with manual=false)     │
 * │              app/sync.all → syncOrchestrator             │
 * └────────────────────┬─────────────────────────────────────┘
 *                      │
 *                      │ Fan-out to user's accounts
 *                      ▼
 * ┌──────────────────────────────────────────────────────────┐
 * │        Account Location Sync (N accounts per user)       │
 * │        app/sync.account_locations → syncLocations        │
 * └────────────────────┬─────────────────────────────────────┘
 *                      │
 *                      │ Fan-out to locations
 *                      ▼
 * ┌──────────────────────────────────────────────────────────┐
 * │     Location Review Sync (N locations per account)       │
 * │     app/sync.location_reviews → syncReviews              │
 * └──────────────────────────────────────────────────────────┘
 *
 * Features:
 * - Runs hourly to keep data fresh
 * - Processes users in batches of 50 to avoid overwhelming the queue
 * - Only syncs users with active Google account connections
 * - Marks syncs as automated (manual: false) for tracking
 * - Gracefully handles empty user lists
 *
 * Benefits:
 * - Scalable: Handles thousands of users efficiently
 * - Resilient: Individual user failures don't affect others
 * - Observable: Each user sync is tracked independently
 * - Rate-limited: Batching prevents queue overload
 */
export const cronScheduler = inngest.createFunction(
  {
    id: "cron-scheduler",
    name: "CRON: Automated User Sync Orchestrator",
    retries: 2,
  },
  [
    { cron: "0 * * * *" }, // Every hour
    { event: "app/cron.sync_all" }, // Manual trigger for testing
  ],
  async ({ step, logger }) => {
    // Step 1: Fetch all unique user IDs who have connected Google accounts
    const activeUsers = await step.run("fetch-active-users", async () => {
      try {
        // Get distinct profileIds from connected Google accounts
        const accounts = await db
          .selectDistinct({
            profileId: googleAccounts.profileId,
          })
          .from(googleAccounts)
          .where(eq(googleAccounts.status, "connected"));

        // Filter out null profileIds (should not happen with schema constraints)
        const userIds = accounts
          .map((account) => account.profileId)
          .filter((id): id is string => id !== null);

        const due = await selectUsersDueForSync(userIds, new Date());

        logger.info(
          `Found ${userIds.length} active user(s) with connected accounts; skipped ${due.skippedFreeDaily} free-daily`,
        );

        return due.userIds;
      } catch (error) {
        logger.error(`Failed to fetch active users: ${error}`);
        throw new Error(
          `Database error while fetching active users: ${error instanceof Error ? error.message : "Unknown error"}`,
          { cause: error },
        );
      }
    });

    // Early return if no active users
    if (activeUsers.length === 0) {
      logger.info("No active users found - skipping automated sync");
      return {
        success: true,
        message: "No active users to sync",
        usersDispatched: 0,
        batchesProcessed: 0,
      };
    }

    // Step 2: Process users in batches to avoid overwhelming the queue
    const BATCH_SIZE = 50;
    const batches: string[][] = [];

    for (let i = 0; i < activeUsers.length; i += BATCH_SIZE) {
      batches.push(activeUsers.slice(i, i + BATCH_SIZE));
    }

    logger.info(
      `Processing ${activeUsers.length} user(s) in ${batches.length} batch(es) of max ${BATCH_SIZE}`,
    );

    // Step 3: Send events in batches
    let totalDispatched = 0;

    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex];

      await step.sendEvent(
        `fan-out-user-syncs-batch-${batchIndex + 1}`,
        batch.map((userId) => ({
          name: "app/sync.all" as const,
          data: {
            userId,
            manual: false, // Automated sync, not triggered manually
          },
        })),
      );

      totalDispatched += batch.length;

      logger.info(
        `Dispatched batch ${batchIndex + 1}/${batches.length}: ${batch.length} user sync event(s)`,
      );

      // Small delay between batches to avoid rate limits (only if more batches remain)
      if (batchIndex < batches.length - 1) {
        await step.sleep(`batch-delay-${batchIndex + 1}`, "2s");
      }
    }

    logger.info(
      `✅ Successfully dispatched ${totalDispatched} user sync event(s) across ${batches.length} batch(es)`,
    );

    return {
      success: true,
      message: `Automated sync dispatched for ${totalDispatched} user(s)`,
      usersDispatched: totalDispatched,
      batchesProcessed: batches.length,
      batchSize: BATCH_SIZE,
    };
  },
);
