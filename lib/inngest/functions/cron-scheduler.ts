// lib/inngest/functions/cron-scheduler.ts
import { eq } from "drizzle-orm";
import { inngest } from "../client";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";

/**
 * CRON Scheduler - Fan-out Orchestrator
 *
 * This function is the entry point for the entire sync process.
 * It runs every 6 hours and dispatches account-level sync events.
 *
 * Architecture:
 * 1. Fetches all connected Google Account IDs from DB
 * 2. Fans out by sending `app/sync.account_locations` event for each account
 * 3. Each account sync then fans out to location-level syncs
 *
 * Benefits:
 * - Scalable: Handles thousands of accounts efficiently
 * - Resilient: Individual account failures don't affect others
 * - Observable: Each account sync is tracked independently
 */
export const cronScheduler = inngest.createFunction(
  {
    id: "cron-scheduler",
    name: "CRON: Fan-out Sync Orchestrator",
    retries: 2,
  },
  [
    { cron: "0 */6 * * *" }, // Every 6 hours
    { event: "app/cron.sync_all" }, // Manual trigger
  ],
  async ({ step, logger }) => {
    // Step 1: Fetch all connected Google Account IDs
    const accountIds = await step.run("fetch-connected-accounts", async () => {
      const accounts = await db
        .select({
          id: googleAccounts.id,
          email: googleAccounts.email,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.status, "connected"));

      logger.info(`Found ${accounts.length} connected accounts to sync`);

      return accounts;
    });

    if (accountIds.length === 0) {
      logger.info("No connected accounts found - skipping sync");
      return {
        success: true,
        message: "No connected accounts to sync",
        accountsDispatched: 0,
      };
    }

    // Step 2: Fan-out - Dispatch sync event for each account
    await step.sendEvent(
      "fan-out-account-syncs",
      accountIds.map((account) => ({
        name: "app/sync.account_locations",
        data: {
          accountId: account.id,
        },
      }))
    );

    logger.info(
      `Successfully dispatched ${accountIds.length} account sync events`
    );

    return {
      success: true,
      message: `Dispatched sync for ${accountIds.length} account(s)`,
      accountsDispatched: accountIds.length,
      accounts: accountIds.map((a) => ({
        id: a.id,
        email: a.email,
      })),
    };
  }
);
