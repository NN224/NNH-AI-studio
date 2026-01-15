import { inngest } from "@/lib/inngest/client";
import { sendEmail } from "@/lib/email/send-email";
import { dailySummaryEmail } from "@/lib/email/templates/daily-summary";
import { OWNER_EMAILS } from "@/lib/config/owner";
import { db } from "@/lib/db";
import {
  systemHealthLogs,
  systemAlerts,
  profiles,
  reviews,
} from "@/lib/db/schema";
import { gte, and, isNull, sql } from "drizzle-orm";

export const sendDailySummary = inngest.createFunction(
  {
    id: "send-daily-summary",
    name: "Send Daily Summary Email",
  },
  { cron: "0 8 * * *" }, // Daily at 8 AM
  async ({ step }) => {
    // Get last 24 hours data
    const yesterday = new Date();
    yesterday.setHours(yesterday.getHours() - 24);

    const stats = await step.run("get-stats", async () => {
      // Health checks stats
      const healthLogs = await db
        .select()
        .from(systemHealthLogs)
        .where(gte(systemHealthLogs.checkedAt, yesterday));

      const totalChecks = healthLogs.length;
      const healthyChecks = healthLogs.filter(
        (l) => l.status === "healthy",
      ).length;
      const warningChecks = healthLogs.filter(
        (l) => l.status === "warning",
      ).length;
      const criticalChecks = healthLogs.filter(
        (l) => l.status === "critical",
      ).length;

      const avgResponseTime =
        totalChecks > 0
          ? healthLogs.reduce((sum, l) => sum + (l.responseTime || 0), 0) /
            totalChecks
          : 0;

      // New users
      const newUsersResult = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(profiles)
        .where(gte(profiles.createdAt, yesterday));
      const newUsers = Number(newUsersResult[0]?.count || 0);

      // New reviews
      const newReviewsResult = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(reviews)
        .where(gte(reviews.createdAt, yesterday));
      const newReviews = Number(newReviewsResult[0]?.count || 0);

      // Unresolved alerts
      const alertsList = await db
        .select()
        .from(systemAlerts)
        .where(
          and(
            isNull(systemAlerts.resolved),
            gte(systemAlerts.createdAt, yesterday),
          ),
        );

      return {
        healthStats: {
          totalChecks,
          healthyChecks,
          warningChecks,
          criticalChecks,
          avgResponseTime,
        },
        newUsers,
        newReviews,
        alerts: alertsList.map((a) => ({
          component: a.component,
          message: a.message,
          severity: a.severity,
        })),
      };
    });

    await step.run("send-email", async () => {
      const html = dailySummaryEmail({
        date: new Date(),
        stats: stats.healthStats,
        newUsers: stats.newUsers,
        newReviews: stats.newReviews,
        alerts: stats.alerts,
      });

      await sendEmail({
        to: [...OWNER_EMAILS],
        subject: `📊 NNH Daily Report - ${new Date().toLocaleDateString()}`,
        html,
      });
    });

    console.warn("📧 [Daily Summary] Email sent");
    return { success: true };
  },
);
