"use server";

// The AI Assistant tab's report actions: one create action per kind (factory.ts) and delete.
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { assistantReports } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import { createReportAction } from "./factory";
import {
  loadAuditContent,
  loadCategoryCheckContent,
  loadSchemaContent,
  loadSearchTermsContent,
} from "./data-loaders";
import {
  loadPostingPlanContent,
  loadReviewAnalysisContent,
} from "./ai-loaders";
import { loadMonthlyReportContent } from "./monthly-loader";
import { loadActionPlanContent } from "./action-plan-loader";
import { loadEventSchemaContent } from "./event-loader";

export const createSchemaReportAction = createReportAction(
  "schema",
  loadSchemaContent,
);

export const createEventSchemaReportAction = createReportAction(
  "event_schema",
  loadEventSchemaContent,
);

export const createAuditReportAction = createReportAction(
  "audit",
  loadAuditContent,
);

export const createReviewAnalysisReportAction = createReportAction(
  "review_analysis",
  loadReviewAnalysisContent,
);

export const createPostingPlanReportAction = createReportAction(
  "posting_plan",
  loadPostingPlanContent,
);

export const createSearchTermsReportAction = createReportAction(
  "search_terms",
  loadSearchTermsContent,
);

export const createCategoryCheckReportAction = createReportAction(
  "categories",
  loadCategoryCheckContent,
);

export const createMonthlyReportAction = createReportAction(
  "monthly_report",
  loadMonthlyReportContent,
);

export const createActionPlanReportAction = createReportAction(
  "action_plan",
  loadActionPlanContent,
);

export const deleteReportAction = createSafeAction(
  z.object({ reportId: z.string().uuid() }),
  async ({ reportId }, ctx): Promise<{ id: string }> => {
    const [report] = await ctx.db
      .select({ locationId: assistantReports.locationId })
      .from(assistantReports)
      .where(
        and(
          eq(assistantReports.id, reportId),
          eq(assistantReports.userId, ctx.user.id),
        ),
      )
      .limit(1);
    if (report === undefined) throw new UserFacingError("Report not found");

    // Deleting must work even when Google no longer reports the profile live.
    const owns = await ctx.helpers.verifyLocationOwnership(report.locationId, {
      allowNotLive: true,
    });
    if (!owns) throw new UserFacingError("Report not found");

    await ctx.db
      .delete(assistantReports)
      .where(
        and(
          eq(assistantReports.id, reportId),
          eq(assistantReports.userId, ctx.user.id),
        ),
      );

    revalidatePath(`/dashboard/locations/${report.locationId}/assistant`);
    return { id: reportId };
  },
);
