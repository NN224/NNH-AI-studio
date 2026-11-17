// app/actions/assistant-reports/action-plan-loader.ts
// The "90-day action plan": sources from code (fresh audit, saved review themes, routines), one
// model call, then code checks. Fewer than three actions kept: nothing saved, nothing counted.
import "server-only";
import { getLocale, getTranslations } from "next-intl/server";
import type { ActionContext } from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { assertQuota } from "@/lib/billing-gate";
import { buildAudit } from "@/lib/assistant/reports/audit";
import {
  ACTION_PLAN_LIMITS,
  buildActionPlanSources,
  verifyActionPlan,
  type ActionPlanSource,
} from "@/lib/assistant/reports/action-plan";
import { runActionPlanModel } from "@/lib/assistant/reports/action-plan-model";
import { planSlotDates } from "@/lib/assistant/reports/posting-plan";
import type { ActionPlanContent } from "@/lib/assistant/reports/types";
import { getActionPlanSource } from "@/app/data/action-plan-source";
import { LOCATION_DENIED, type LoadedReport } from "./factory";

// English value of an action_errors key, translated by the safe-action wrapper.
const ACTION_PLAN_FAILED =
  "The 90-day plan could not be written. Nothing was saved or counted. Please try again.";

function planInputs(
  sources: readonly ActionPlanSource[],
  reviewAnalysis: boolean,
): ActionPlanContent["inputs"] {
  const count = (kinds: readonly string[]): number =>
    sources.filter((s) => kinds.includes(s.why.kind)).length;
  return {
    findings: count(["audit"]),
    themes: count(["complaint", "praise"]),
    reviewAnalysis,
  };
}

export async function loadActionPlanContent(
  ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<ActionPlanContent>> {
  await assertQuota(ctx.user.id, "aiReportsPerMonth");
  const source = await getActionPlanSource(ctx.user.id, locationId);
  if (source === null) throw new UserFacingError(LOCATION_DENIED);
  const locale = (await getLocale()) === "ar" ? "ar" : "en";
  const t = await getTranslations({ locale, namespace: "assistant_reports" });
  const sources = buildActionPlanSources(
    buildAudit(source.facts),
    source.analysis,
    t,
  );
  const fail = (reason: string): never => {
    logger.warn({ action: "actionPlanReport", locationId, error: reason });
    throw new UserFacingError(ACTION_PLAN_FAILED);
  };
  const generation = await runActionPlanModel(
    source.businessType,
    sources,
    locale,
  ).catch((error: unknown) =>
    fail(error instanceof Error ? error.message : String(error)),
  );
  const { items, fromModel } = verifyActionPlan(generation.output, sources);
  // Nothing saved, nothing counted: usage is logged only after a report is saved.
  if (fromModel < ACTION_PLAN_LIMITS.minActions) {
    fail(
      `only ${fromModel} of ${generation.output.actions.length} actions passed`,
    );
  }
  const { output, ...usage } = generation;
  return {
    content: {
      start: planSlotDates(new Date()).start,
      items,
      inputs: planInputs(sources, source.analysis !== null),
    },
    usage: {
      ...usage,
      metadata: {
        report: "action_plan",
        locale,
        sources: sources.length,
        actionsFromModel: output.actions.length,
        actionsKept: fromModel,
        actionsAdded: items.length - fromModel,
      },
    },
  };
}
