// lib/inngest/functions/sync-orchestrator.ts
import { eq } from "drizzle-orm";
import { inngest } from "../client";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";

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
  },
  { event: "app/sync.all" },
  async ({ event, step, logger }) => {
    const { userId, manual } = event.data;

    // Step 1: Log that sync has started
    await step.run("log-sync-start", async () => {
      logger.info(
        `🚀 Starting ${manual ? "MANUAL" : "AUTOMATED"} global sync for user: ${userId}`
      );
      return { userId, manual, startedAt: new Date().toISOString() };
    });

    // Step 2: Fetch all connected accounts for this user
    const userAccounts = await step.run("fetch-user-accounts", async () => {
      try {
        const accounts = await db
          .select({
            id: googleAccounts.id,
            email: googleAccounts.email,
            googleAccountId: googleAccounts.googleAccountId,
            status: googleAccounts.status,
          })
          .from(googleAccounts)
          .where(eq(googleAccounts.profileId, userId));

        // Filter to only connected accounts
        const connectedAccounts = accounts.filter(
          (account) => account.status === "connected"
        );

        logger.info(
          `Found ${connectedAccounts.length} connected account(s) for user ${userId} (${accounts.length} total)`
        );

        if (connectedAccounts.length === 0) {
          logger.warn(
            `No connected accounts found for user ${userId}. Sync will not proceed.`
          );
        }

        return connectedAccounts;
      } catch (error) {
        logger.error(`Failed to fetch accounts for user ${userId}: ${error}`);
        throw new Error(
          `Database error while fetching user accounts: ${error instanceof Error ? error.message : "Unknown error"}`
        );
      }
    });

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

    // Step 3: Fan-out - Dispatch location sync for each connected account
    try {
      await step.sendEvent(
        "fan-out-location-syncs",
        userAccounts.map((account) => ({
          name: "app/sync.account_locations" as const,
          data: {
            accountId: account.id,
          },
        }))
      );

      logger.info(
        `✅ Successfully dispatched ${userAccounts.length} location sync event(s) for user ${userId}`
      );
    } catch (error) {
      logger.error(
        `Failed to dispatch location sync events for user ${userId}: ${error}`
      );
      throw new Error(
        `Failed to fan-out location syncs: ${error instanceof Error ? error.message : "Unknown error"}`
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
  }
);
