// app/actions/assistant-reports/factory.ts
// The one shape every "create report" server action shares: ownership check, the kind's loader,
// one saved row, and usage logged only after the row exists.
import "server-only";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { assistantReports } from "@/lib/db/schema";
import {
  createSafeAction,
  type ActionContext,
  type ActionState,
} from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { trackAIUsage } from "@/lib/ai/track-usage";
import { catalogueEntry } from "@/lib/assistant/reports/catalogue";
import type { EventSchemaContent } from "@/lib/assistant/reports/event-types";
import type {
  ActionPlanContent,
  AuditReportContent,
  CategoryCheckContent,
  MonthlyReportContent,
  PostingPlanContent,
  ReportKind,
  ReviewAnalysisContent,
  SchemaReportContent,
  SearchTermsReportContent,
} from "@/lib/assistant/reports/types";

export const LOCATION_DENIED =
  "Location not found or you don't have permission to modify it.";

type ReportContent =
  | SchemaReportContent
  | AuditReportContent
  | ReviewAnalysisContent
  | PostingPlanContent
  | SearchTermsReportContent
  | CategoryCheckContent
  | MonthlyReportContent
  | ActionPlanContent
  | EventSchemaContent;

/** Tokens of the model call behind a report; logged once the report is saved. */
export interface ReportUsage {
  modelName: string;
  tokensInput: number;
  tokensOutput: number;
  cachedInputTokens: number | undefined;
  metadata: Record<string, unknown>;
}

export interface LoadedReport<TContent> {
  content: TContent;
  /** Only when a model's output is saved; also counts against aiReportsPerMonth. */
  usage?: ReportUsage;
}

type ReportLoader<TContent> = (
  ctx: ActionContext,
  locationId: string,
) => Promise<LoadedReport<TContent>>;

const locationInput = z.object({ locationId: z.string().uuid() });

// A saved report stays saved even if its usage row cannot be written.
async function logReportUsage(
  ctx: ActionContext,
  locationId: string,
  reportId: string,
  usage: ReportUsage,
): Promise<void> {
  try {
    await trackAIUsage({
      userId: ctx.user.id,
      locationId,
      actionType: "report",
      modelName: usage.modelName,
      tokensInput: usage.tokensInput,
      tokensOutput: usage.tokensOutput,
      cachedInputTokens: usage.cachedInputTokens,
      metadata: { ...usage.metadata, reportId },
    });
  } catch (error) {
    logger.warn({
      action: "reportUsage",
      reportId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/** One server action per report kind: same ownership rule, same saving; only the content differs. */
export function createReportAction<TContent extends ReportContent>(
  kind: ReportKind,
  load: ReportLoader<TContent>,
): (input: { locationId: string }) => Promise<ActionState<{ id: string }>> {
  return createSafeAction(
    locationInput,
    async ({ locationId }, ctx): Promise<{ id: string }> => {
      // Also refuses a profile not live on Google (action_errors.not_live_on_google).
      if ((await ctx.helpers.verifyLocationOwnership(locationId)) !== true) {
        throw new UserFacingError(LOCATION_DENIED);
      }
      const { content, usage } = await load(ctx, locationId);
      const entry = catalogueEntry(kind);
      const locale = await getLocale();
      const t = await getTranslations({
        locale,
        namespace: "assistant_reports",
      });
      const [report] = await ctx.db
        .insert(assistantReports)
        .values({
          userId: ctx.user.id,
          locationId,
          kind,
          title: entry === undefined ? kind : t(entry.titleKey),
          locale,
          status: "ready",
          content,
        })
        .returning({ id: assistantReports.id });
      if (usage !== undefined) {
        await logReportUsage(ctx, locationId, report.id, usage);
      }

      revalidatePath(`/dashboard/locations/${locationId}/assistant`);
      return { id: report.id };
    },
  );
}
