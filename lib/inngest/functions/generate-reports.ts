import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import { locations, scheduledReports } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  generateReportPDF,
  sendReportEmail,
} from "@/lib/services/report-service";
import { logError } from '@/lib/logger/newrelic';

export const generateReportsJob = inngest.createFunction(
  { id: "generate-scheduled-reports", name: "Generate Scheduled Reports" },
  { cron: "0 9 * * 1" }, // Every Monday at 9:00 AM
  async ({ step }) => {
    const reportsToRun = await step.run("fetch-reports", async () =>
      db
        .select({
          id: scheduledReports.id,
          locationId: scheduledReports.locationId,
          recipients: scheduledReports.recipients,
          locationName: locations.locationName,
          sendCount: scheduledReports.sendCount,
        })
        .from(scheduledReports)
        .innerJoin(locations, eq(scheduledReports.locationId, locations.id))
        .where(eq(scheduledReports.isActive, true)),
    );

    if (!reportsToRun.length) {
      return { processed: 0, message: "No active reports found" };
    }

    const results: Array<{
      success: boolean;
      reportId: string;
      error?: unknown;
    }> = [];

    for (const report of reportsToRun) {
      const result = await step.run(`process-report-${report.id}`, async () => {
        try {
          const pdfBuffer = await generateReportPDF(report.locationId);

          if (report.recipients && report.recipients.length > 0) {
            await sendReportEmail({
              reportId: report.id,
              locationName: report.locationName,
              recipients: report.recipients,
              pdfBuffer,
              periodStart: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
              periodEnd: new Date(),
            });
          }

          await db
            .update(scheduledReports)
            .set({
              lastSentAt: new Date(),
              sendCount: (Number(report.sendCount) || 0) + 1,
            })
            .where(eq(scheduledReports.id, report.id));

          return { success: true, reportId: report.id };
        } catch (error) {
          logError(`Failed to generate report ${report.id}`, error);
          return { success: false, reportId: report.id, error };
        }
      });

      results.push(result);
    }

    return { processed: results.length, details: results };
  },
);
