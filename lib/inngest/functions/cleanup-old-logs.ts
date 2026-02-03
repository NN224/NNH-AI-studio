import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import { systemHealthLogs, systemAlerts } from "@/lib/db/schema";
import { lt, and, isNotNull } from "drizzle-orm";
import { logError } from '@/lib/logger/newrelic';

/**
 * Cleanup old health logs (keep last 7 days)
 * Cleanup resolved alerts (keep last 30 days)
 * Runs daily at 2 AM
 */
export const cleanupOldLogs = inngest.createFunction(
  {
    id: "cleanup-old-logs",
    name: "Cleanup Old Health Logs",
  },
  { cron: "0 2 * * *" }, // Daily at 2 AM
  async ({ step }) => {
    console.warn("\n🧹 [Cleanup] Starting...");

    // Delete logs older than 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const deletedLogs = await step.run("delete-old-logs", async () => {
      try {
        await db
          .delete(systemHealthLogs)
          .where(lt(systemHealthLogs.checkedAt, sevenDaysAgo));

        // Return approximate count
        return 0; // Drizzle doesn't return rowCount reliably
      } catch (error) {
        logError("[Cleanup] Error deleting logs:", error);
        return 0;
      }
    });

    // Delete resolved alerts older than 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const deletedAlerts = await step.run("delete-old-alerts", async () => {
      try {
        await db
          .delete(systemAlerts)
          .where(
            and(
              isNotNull(systemAlerts.resolved),
              lt(systemAlerts.resolved, thirtyDaysAgo),
            ),
          );

        return 0; // Drizzle doesn't return rowCount reliably
      } catch (error) {
        logError("[Cleanup] Error deleting alerts:", error);
        return 0;
      }
    });

    console.warn(
      `✅ [Cleanup] Complete: ${deletedLogs} logs, ${deletedAlerts} alerts deleted`,
    );

    return { deletedLogs, deletedAlerts };
  },
);
