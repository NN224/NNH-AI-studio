// lib/assistant/reports/action-plan-text.ts
// Months, "Why" lines and the plain-text copy of a saved 90-day plan, in the reader's language.
// The body and the Copy button both use these, so they always say the same thing.
import {
  auditActionLabel,
  auditFindingText,
  type AuditTranslate,
} from "./audit-text";
import { addDays, formatDayRange } from "./posting-plan-text";
import type { ActionPlanContent, ActionPlanItem, ActionPlanWhy } from "./types";

/** Each plan month is a 30-day block from the plan's start. */
const MONTH_DAYS = 30;

export interface PlanMonth {
  /** 1-based. */
  month: number;
  from: string;
  to: string;
  items: ActionPlanItem[];
}

/** The sentence behind an action, or null for an audit finding this version has no words for. */
export function actionPlanWhyText(
  why: ActionPlanWhy,
  t: AuditTranslate,
): string | null {
  switch (why.kind) {
    case "audit":
      return auditFindingText(why.finding, t);
    case "complaint":
    case "praise":
      return t(`action_plan_theme_${why.kind}`, {
        title: why.title,
        count: why.count,
      });
    case "routine":
      return t(`action_plan_routine.${why.routine}`);
  }
}

/** The plan's months that have actions, each with its 30-day range. */
export function planMonths(content: ActionPlanContent): PlanMonth[] {
  const months = [...new Set(content.items.map((i) => i.month))].sort(
    (a, b) => a - b,
  );
  return months.map((month) => ({
    month,
    from: addDays(content.start, (month - 1) * MONTH_DAYS),
    to: addDays(content.start, month * MONTH_DAYS - 1),
    items: content.items.filter((item) => item.month === month),
  }));
}

/** "Month 1 · Nov 18 – Dec 17". */
export function planMonthHeading(
  month: PlanMonth,
  t: AuditTranslate,
  locale: string,
): string {
  const range = formatDayRange(month.from, month.to, locale);
  return t("action_plan_month", { month: month.month, range });
}

/** Actions answering a finding or a guest theme, and routines. */
export function actionPlanCounts(content: ActionPlanContent): {
  sourced: number;
  routines: number;
} {
  const routines = content.items.filter((i) => i.why.kind === "routine").length;
  return { sourced: content.items.length - routines, routines };
}

/** The lines under the intro: what the plan could not draw on. */
export function actionPlanNotes(
  content: ActionPlanContent,
  t: AuditTranslate,
): string[] {
  const { findings, themes, reviewAnalysis } = content.inputs;
  return [
    ...(findings === 0 && themes === 0 ? [t("action_plan_note_routines")] : []),
    ...(reviewAnalysis ? [] : [t("action_plan_note_no_analysis")]),
  ];
}

function itemText(item: ActionPlanItem, t: AuditTranslate): string {
  const why = item.added ? null : actionPlanWhyText(item.why, t);
  return [
    `- ${item.title}`,
    item.detail === "" ? "" : `  ${item.detail}`,
    why === null ? "" : `  ${t("action_plan_why", { why })}`,
    `  ${auditActionLabel(item.action, t)}`,
  ]
    .filter((line) => line !== "")
    .join("\n");
}

/** The whole plan as plain text, for the viewer's Copy button. */
export function actionPlanPlainText(
  title: string,
  content: ActionPlanContent,
  t: AuditTranslate,
  locale: string,
): string {
  const months = planMonths(content).map((month) =>
    [
      planMonthHeading(month, t, locale),
      ...month.items.map((item) => itemText(item, t)),
    ].join("\n"),
  );
  return [
    title,
    t("action_plan_intro"),
    ...actionPlanNotes(content, t),
    ...months,
  ].join("\n\n");
}
