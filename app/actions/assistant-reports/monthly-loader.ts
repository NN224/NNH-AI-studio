// app/actions/assistant-reports/monthly-loader.ts
// The "Monthly report": numbers from code first, then an optional written summary. The summary
// never blocks the report: no credit, a failed call or a failed check saves the numbers only,
// and only a saved summary is counted against aiReportsPerMonth.
import "server-only";
import { getLocale } from "next-intl/server";
import type { ActionContext } from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { assertQuota, QuotaExceededError } from "@/lib/billing-gate";
import type { Locale } from "@/lib/i18n/locale";
import { buildMonthlyReport } from "@/lib/assistant/reports/monthly-report";
import {
  summaryFacts,
  verifyMonthlySummary,
} from "@/lib/assistant/reports/monthly-report-summary";
import { runMonthlySummaryModel } from "@/lib/assistant/reports/monthly-report-model";
import type { MonthlyReportContent } from "@/lib/assistant/reports/types";
import { getMonthlyReportFacts } from "@/app/data/monthly-report-source";
import { LOCATION_DENIED, type LoadedReport } from "./factory";

// English value of an action_errors key, translated by the safe-action wrapper.
const MONTHLY_FAILED =
  "Your Google performance numbers and reviews could not be loaded. Nothing was saved. Please try again in a few minutes.";

const errorText = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** null when an AI report may be used; otherwise why the written part is left out. */
async function missingCredit(
  userId: string,
  locationId: string,
): Promise<MonthlyReportContent["writtenMissing"]> {
  try {
    await assertQuota(userId, "aiReportsPerMonth");
    return null;
  } catch (error) {
    if (error instanceof QuotaExceededError) return "no_credit";
    logger.warn({
      action: "monthlyReportQuota",
      locationId,
      error: errorText(error),
    });
    return "unavailable";
  }
}

async function addWrittenPart(
  content: MonthlyReportContent,
  locale: Locale,
  locationId: string,
): Promise<LoadedReport<MonthlyReportContent>> {
  const facts = summaryFacts(content);
  const generation = await runMonthlySummaryModel(facts, locale).catch(
    (error: unknown) => {
      logger.warn({
        action: "monthlyReportSummary",
        locationId,
        error: errorText(error),
      });
      return null;
    },
  );
  const written =
    generation === null ? null : verifyMonthlySummary(generation.output, facts);
  // Not saved, not counted.
  if (generation === null || written === null) {
    return { content: { ...content, writtenMissing: "unavailable" } };
  }
  const { output: _output, ...usage } = generation;
  return {
    content: { ...content, written },
    usage: {
      ...usage,
      metadata: { report: "monthly_report", locale, month: content.month },
    },
  };
}

export async function loadMonthlyReportContent(
  ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<MonthlyReportContent>> {
  const facts = await getMonthlyReportFacts(locationId);
  if (facts === null) throw new UserFacingError(LOCATION_DENIED);
  const content = buildMonthlyReport(facts);
  if (content === null) throw new UserFacingError(MONTHLY_FAILED);

  const missing = await missingCredit(ctx.user.id, locationId);
  if (missing !== null)
    return { content: { ...content, writtenMissing: missing } };
  const locale = (await getLocale()) === "ar" ? "ar" : "en";
  return addWrittenPart(content, locale, locationId);
}
