// lib/inngest/functions/cleanup-search-cache.ts
import { lt } from "drizzle-orm";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { semanticSearchCache } from "@/lib/db/schema";

/**
 * Semantic Search Cache Cleanup
 *
 * Deletes rows in `semantic_search_cache` whose `expires_at` is in the past.
 *
 * Why this exists:
 * Expired cache rows are never read (every read filters on `expiresAt`), but
 * nothing used to delete them either — the only cleanup trigger was a button in
 * the admin dashboard, which was removed. Without this job the table grows
 * without bound.
 *
 * Schedule: daily at 03:30 UTC (07:30 Dubai time), half an hour after the daily
 * brief job so the two don't contend for the same connection pool.
 *
 * The `expires_at` index (`semantic_search_cache_expires_at_idx`) makes the
 * delete an index range scan rather than a sequential scan.
 */
export const cleanupSearchCache = inngest.createFunction(
  {
    id: "cleanup-search-cache",
    name: "CRON: Cleanup Expired Semantic Search Cache",
    retries: 2,
  },
  [
    { cron: "30 3 * * *" }, // Daily at 07:30 Dubai time (UTC+4)
    { event: "app/cron.cleanup_search_cache" }, // Manual trigger for testing
  ],
  async ({ step, logger }) => {
    const deletedCount = await step.run("delete-expired-rows", async () => {
      try {
        const result = await db
          .delete(semanticSearchCache)
          .where(lt(semanticSearchCache.expiresAt, new Date()))
          .returning({ id: semanticSearchCache.id });

        return result.length;
      } catch (error) {
        logger.error(`Failed to delete expired cache rows: ${error}`);
        throw new Error(
          `Database error while cleaning search cache: ${
            error instanceof Error ? error.message : "Unknown error"
          }`,
          { cause: error },
        );
      }
    });

    logger.info(`Deleted ${deletedCount} expired search cache row(s)`);

    return {
      success: true,
      deletedCount,
    };
  },
);
