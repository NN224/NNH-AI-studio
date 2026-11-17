// lib/inngest/functions/sync-orchestrator.ts
import { and, eq, inArray } from "drizzle-orm";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, locations } from "@/lib/db/schema";
import {
  partitionSyncAccounts,
  setDemoLocationsSyncing,
} from "../utils/demo-accounts";

// ============================================================================
// Dead Letter Handler - Reset sync state on permanent failures
// ============================================================================

/**
 * Handles permanent sync failures by resetting location sync state.
 * Called by Inngest's onFailure lifecycle hook after all retries are exhausted.
 */
async function handleSyncFailure(
  userId: string,
  error: Error,
  logger: {
    error: (msg: string, data?: unknown) => void;
    info: (msg: string) => void;
  },
): Promise<void> {
  logger.error(
    `🚨 [Dead Letter] Sync orchestrator failed permanently for user: ${userId}`,
    {
      error: error.message,
      stack: error.stack,
    },
  );

  try {
    // Find all accounts for this user
    const userAccountIds = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, userId));

    if (userAccountIds.length === 0) {
      logger.info(`[Dead Letter] No accounts found for user ${userId}`);
      return;
    }

    const accountIds = userAccountIds.map((a) => a.id);

    // Reset all locations that might be stuck in syncing state
    await db
      .update(locations)
      .set({
        isSyncing: false,
        lastSyncStatus: "failed",
        lastSyncError: error.message.substring(0, 500), // Truncate to avoid DB issues
        updatedAt: new Date(),
      })
      .where(inArray(locations.accountId, accountIds));

    logger.info(
      `[Dead Letter] Reset sync state for locations belonging to ${accountIds.length} account(s)`,
    );
  } catch (dbError) {
    // Log but don't throw - we don't want to fail the failure handler
    logger.error(`[Dead Letter] Failed to reset sync state: ${dbError}`);
  }
}

/**
 * Sync Orchestrator - Global User-Level Sync
 *
 * This function orchestrates a complete sync for a specific user.
 * It can be triggered manually or programmatically.
 *
 * Architecture Flow:
 * ┌──────────────────────────────────────────────────────────┐
 * │              Sync Orchestrator (app/sync.all)            │
 * │           Triggered by: Manual or Programmatic           │
 * └────────────────────┬─────────────────────────────────────┘
 *                      │
 *                      │ Step 1: Log sync start
 *                      │ Step 2: Fetch all user's accounts
 *                      │ Step 3: Fan-out to each account
 *                      ▼
 * ┌──────────────────────────────────────────────────────────┐
 * │        Account Location Sync (N accounts per user)       │
 * │            app/sync.account_locations                    │
 * └────────────────────┬─────────────────────────────────────┘
 *                      │
 *                      │ Existing fan-out continues...
 *                      ▼
 * ┌──────────────────────────────────────────────────────────┐
 * │     Location Review Sync (N locations per account)       │
 * │           app/sync.location_reviews                      │
 * └──────────────────────────────────────────────────────────┘
 *
 * Error Handling:
 * - If no accounts found for user, returns success with 0 accounts
 * - If location sync fails for one account, others continue independently
 * - Retries up to 2 times on transient failures
 *
 * Usage:
 * ```typescript
 * // Manual trigger
 * await inngest.send({
 *   name: "app/sync.all",
 *   data: {
 *     userId: "user_123",
 *     manual: true,
 *   },
 * });
 * ```
 */
export const syncOrchestrator = inngest.createFunction(
  {
    id: "sync-orchestrator",
    name: "Sync Orchestrator: Global User Sync",
    retries: 2,
    // One global sync per user at a time; repeat triggers queue behind it.
    concurrency: { key: "event.data.userId", limit: 1 },
    onFailure: async ({ event, error, logger }) => {
      // Dead Letter Handler - called after all retries are exhausted
      const userId = event.data.event.data.userId;
      await handleSyncFailure(userId, error, logger);
    },
  },
  { event: "app/sync.all" },
  async ({ event, step, logger }) => {
    const { userId, manual, scopeFilter } = event.data;

    // Step 1: Log that sync has started
    await step.run("log-sync-start", async () => {
      const syncType = scopeFilter
        ? `${scopeFilter.toUpperCase()}-ONLY`
        : "FULL";
      logger.info(
        `🚀 Starting ${manual ? "MANUAL" : "AUTOMATED"} ${syncType} sync for user: ${userId}`,
      );
      return {
        userId,
        manual,
        scopeFilter,
        startedAt: new Date().toISOString(),
      };
    });

    // Step 2: Fetch all connected accounts for this user (demo accounts apart)
    // New step id: a run started before this change replays an array result under the old id.
    const { real: userAccounts, demo: demoAccounts } = await step.run(
      "fetch-sync-accounts",
      async () => {
        try {
          const accounts = await db
            .select({
              id: googleAccounts.id,
              email: googleAccounts.googleEmail,
              googleAccountId: googleAccounts.googleAccountId,
              status: googleAccounts.status,
              isDemo: googleAccounts.isDemo,
            })
            .from(googleAccounts)
            .where(eq(googleAccounts.profileId, userId));

          // Connected accounts only; demo accounts never reach Google
          const split = partitionSyncAccounts(accounts);

          logger.info(
            `Found ${split.real.length} connected account(s) for user ${userId} (${accounts.length} total, ${split.demo.length} demo)`,
          );

          if (split.real.length === 0 && split.demo.length === 0) {
            logger.warn(
              `No connected accounts found for user ${userId}. Sync will not proceed.`,
            );
          }

          return split;
        } catch (error) {
          logger.error(`Failed to fetch accounts for user ${userId}: ${error}`);
          throw new Error(
            `Database error while fetching user accounts: ${error instanceof Error ? error.message : "Unknown error"}`,
            { cause: error },
          );
        }
      },
    );

    // A demo account's sync touches only its locations' sync state, so the
    // Sync buttons finish as usual ("synced just now").
    if (demoAccounts.length > 0) {
      const demoIds = demoAccounts.map((account) => account.id);
      await step.run("demo-sync-start", () =>
        setDemoLocationsSyncing(demoIds, true),
      );
      await step.sleep("demo-sync-wait", "4s");
      await step.run("demo-sync-finish", () =>
        setDemoLocationsSyncing(demoIds, false),
      );
    }

    // Early return if no connected accounts
    if (userAccounts.length === 0) {
      logger.info(`No connected accounts to sync for user ${userId}`);
      return {
        success: true,
        message: "No connected accounts to sync",
        userId,
        manual,
        accountsFound: 0,
        accountsDispatched: 0,
      };
    }

    // Step 3: Fan-out - Dispatch sync events based on scope
    try {
      // Determine effective scope (handle unimplemented scopes)
      let effectiveScope = scopeFilter;

      if (scopeFilter === "reviews") {
        logger.info(`📝 Executing Reviews-Only Fan-out...`);

        // 1. Fetch all locations for these accounts directly from DB
        const allLocationIds = await step.run(
          "fetch-all-locations",
          async () => {
            const accountIds = userAccounts.map((a) => a.id);
            if (accountIds.length === 0) return [];

            return await db
              .select({ id: locations.id, accountId: locations.accountId })
              .from(locations)
              .where(
                and(
                  inArray(locations.accountId, accountIds),
                  eq(locations.isLiveOnGoogle, true),
                ),
              );
          },
        );

        // 2. Dispatch Review Sync Events directly
        if (allLocationIds.length > 0) {
          await step.sendEvent(
            "fan-out-review-syncs",
            allLocationIds.map((loc) => ({
              name: "app/sync.location_reviews",
              data: {
                locationId: loc.id,
                accountId: loc.accountId,
              },
            })),
          );
          logger.info(
            `✅ Dispatched ${allLocationIds.length} review sync events.`,
          );
        }

        effectiveScope = "reviews"; // Mark as handled
      }

      // Media-only sync - dispatch media sync for all existing locations
      if (scopeFilter === "media") {
        logger.info(`📸 Executing Media-Only Fan-out...`);

        // 1. Fetch all locations for these accounts directly from DB
        const allLocationIds = await step.run(
          "fetch-all-locations-for-media",
          async () => {
            const accountIds = userAccounts.map((a) => a.id);
            if (accountIds.length === 0) return [];

            return await db
              .select({ id: locations.id, accountId: locations.accountId })
              .from(locations)
              .where(
                and(
                  inArray(locations.accountId, accountIds),
                  eq(locations.isLiveOnGoogle, true),
                ),
              );
          },
        );

        // 2. Dispatch Media Sync Events directly
        if (allLocationIds.length > 0) {
          await step.sendEvent(
            "fan-out-media-syncs",
            allLocationIds.map((loc) => ({
              name: "app/sync.location_media",
              data: {
                locationId: loc.id,
                accountId: loc.accountId,
              },
            })),
          );
          logger.info(
            `✅ Dispatched ${allLocationIds.length} media sync events.`,
          );
        }

        effectiveScope = "media"; // Mark as handled
      }

      // Posts-only sync - dispatch posts sync for all existing locations
      if (scopeFilter === "posts") {
        logger.info(`📝 Executing Posts-Only Fan-out...`);

        // 1. Fetch all locations for these accounts directly from DB
        const allLocationIds = await step.run(
          "fetch-all-locations-for-posts",
          async () => {
            const accountIds = userAccounts.map((a) => a.id);
            if (accountIds.length === 0) return [];

            return await db
              .select({ id: locations.id, accountId: locations.accountId })
              .from(locations)
              .where(
                and(
                  inArray(locations.accountId, accountIds),
                  eq(locations.isLiveOnGoogle, true),
                ),
              );
          },
        );

        // 2. Dispatch Posts Sync Events directly
        if (allLocationIds.length > 0) {
          await step.sendEvent(
            "fan-out-posts-syncs",
            allLocationIds.map((loc) => ({
              name: "resource/posts.sync",
              data: {
                locationId: loc.id,
              },
            })),
          );
          logger.info(
            `✅ Dispatched ${allLocationIds.length} posts sync events.`,
          );
        }

        effectiveScope = "posts"; // Mark as handled
      }

      // Default behavior: sync locations (which triggers review sync)
      if (!effectiveScope || effectiveScope === "locations") {
        await step.sendEvent(
          "fan-out-location-syncs",
          userAccounts.map((account) => ({
            name: "app/sync.account_locations" as const,
            data: {
              accountId: account.id,
            },
          })),
        );

        const syncType = effectiveScope === "locations" ? "location" : "full";
        logger.info(
          `✅ Successfully dispatched ${userAccounts.length} ${syncType} sync event(s) for user ${userId}`,
        );
      }
    } catch (error) {
      logger.error(
        `Failed to dispatch sync events for user ${userId}: ${error}`,
      );
      throw new Error(
        `Failed to fan-out syncs: ${error instanceof Error ? error.message : "Unknown error"}`,
        { cause: error },
      );
    }

    // Return success summary
    return {
      success: true,
      message: `Dispatched sync for ${userAccounts.length} account(s)`,
      userId,
      manual,
      accountsFound: userAccounts.length,
      accountsDispatched: userAccounts.length,
      accounts: userAccounts.map((account) => ({
        id: account.id,
        email: account.email,
        googleAccountId: account.googleAccountId,
      })),
    };
  },
);
