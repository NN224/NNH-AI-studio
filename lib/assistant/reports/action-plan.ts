// lib/assistant/reports/action-plan.ts
// The "90-day action plan" report, pure parts: the sources an action may cite (audit findings,
// review themes, routines), the shape the model answers in, and the checks that keep only
// actions tied to a real source, with no number the source does not state.
import { z } from "zod";
import { actionPlanWhyText } from "./action-plan-text";
import type { AuditTranslate } from "./audit-text";
import { cleanModelText, numbersAreKnown } from "./text-checks";
import {
  ACTION_PLAN_ROUTINES,
  AUDIT_SEVERITIES,
  type ActionPlanItem,
  type ActionPlanRoutine,
  type ActionPlanWhy,
  type AuditAction,
  type AuditReportContent,
  type AuditSeverity,
  type ReviewAnalysisContent,
} from "./types";

export const ACTION_PLAN_LIMITS = {
  months: 3,
  perMonth: 4,
  /** Below this many actions kept from the model the plan is not saved. */
  minActions: 3,
  // The prompt asks for 8; the cut is only a guard against run-on titles.
  titleWords: 12,
} as const;

/** One thing an action may answer, with the sentence the model reads in the creation locale. */
export interface ActionPlanSource {
  /** A1.. audit findings, C1.. complaints, P1.. praise, R1.. routines. */
  ref: string;
  sentence: string;
  /** Audit findings only. */
  severity: AuditSeverity | null;
  why: ActionPlanWhy;
  action: AuditAction;
  /** The action code adds when the model leaves this source out ("fix first" findings only). */
  added: { title: string; detail: string } | null;
}

export const actionPlanModelSchema = z.object({
  actions: z.array(
    z.object({
      month: z.number().int().describe("1, 2 or 3"),
      title: z.string().describe("At most 8 words"),
      detail: z.string().describe("1 to 2 sentences: what to do in the app"),
      source: z.string().describe("The ref of exactly one source, like A1"),
    }),
  ),
});
export type ActionPlanModelOutput = z.infer<typeof actionPlanModelSchema>;
type ModelAction = ActionPlanModelOutput["actions"][number];

const tab = (
  name: Extract<AuditAction, { kind: "tab" }>["tab"],
): AuditAction => ({
  kind: "tab",
  tab: name,
});

/** Where each routine is done. */
const ROUTINE_ACTIONS: Record<ActionPlanRoutine, AuditAction> = {
  weekly_post: tab("posts"),
  reply_reviews: tab("reviews"),
  monthly_report: tab("assistant"),
  search_terms: tab("performance"),
  photos: tab("profile"),
};

const rank = (severity: AuditSeverity): number =>
  AUDIT_SEVERITIES.indexOf(severity);

function auditSources(
  audit: AuditReportContent,
  t: AuditTranslate,
): ActionPlanSource[] {
  // Findings without a place to act on (the rating, the views) are facts, not actions.
  const findings = audit.areas
    .flatMap((area) => area.findings)
    .filter((f) => f.severity !== "good" && f.action !== undefined)
    .sort((a, b) => rank(a.severity) - rank(b.severity));
  return findings
    .flatMap((finding) => {
      const why: ActionPlanWhy = { kind: "audit", finding };
      const sentence = actionPlanWhyText(why, t);
      const action = finding.action;
      return sentence === null || action === undefined
        ? []
        : [{ finding, why, sentence, action }];
    })
    .map(({ finding, why, sentence, action }, index) => ({
      ref: `A${index + 1}`,
      sentence,
      severity: finding.severity,
      why,
      action,
      added:
        finding.severity === "high"
          ? {
              title: sentence,
              detail: t("action_plan_added_detail"),
            }
          : null,
    }));
}

function themeSources(
  analysis: Pick<ReviewAnalysisContent, "complaints" | "praise"> | null,
  t: AuditTranslate,
): ActionPlanSource[] {
  if (analysis === null) return [];
  const of =
    (kind: "complaint" | "praise", prefix: string) =>
    (
      theme: { title: string; count: number },
      index: number,
    ): ActionPlanSource => {
      const why: ActionPlanWhy = {
        kind,
        title: theme.title,
        count: theme.count,
      };
      return {
        ref: `${prefix}${index + 1}`,
        sentence: actionPlanWhyText(why, t) ?? theme.title,
        severity: null,
        why,
        action: tab(kind === "complaint" ? "reviews" : "posts"),
        added: null,
      };
    };
  return [
    ...analysis.complaints.map(of("complaint", "C")),
    ...analysis.praise.map(of("praise", "P")),
  ];
}

/** Every source of a plan: worst audit findings first, then guest themes, then routines. */
export function buildActionPlanSources(
  audit: AuditReportContent,
  analysis: Pick<ReviewAnalysisContent, "complaints" | "praise"> | null,
  t: AuditTranslate,
): ActionPlanSource[] {
  const routines = ACTION_PLAN_ROUTINES.map((routine, index) => {
    const why: ActionPlanWhy = { kind: "routine", routine };
    return {
      ref: `R${index + 1}`,
      sentence: actionPlanWhyText(why, t) ?? routine,
      severity: null,
      why,
      action: ROUTINE_ACTIONS[routine],
      added: null,
    };
  });
  return [...auditSources(audit, t), ...themeSources(analysis, t), ...routines];
}

const capWords = (text: string, words: number): string =>
  text.split(" ").slice(0, words).join(" ");

/** The model's action as a plan item, or null when it breaks a rule on its own. */
function toItem(
  action: ModelAction,
  sources: ReadonlyMap<string, ActionPlanSource>,
): ActionPlanItem | null {
  const source = sources.get(action.source.trim().toUpperCase());
  const month = action.month;
  if (source === undefined || !Number.isInteger(month)) return null;
  if (month < 1 || month > ACTION_PLAN_LIMITS.months) return null;
  const title = capWords(
    cleanModelText(action.title),
    ACTION_PLAN_LIMITS.titleWords,
  );
  const detail = cleanModelText(action.detail);
  if (title === "") return null;
  if (!numbersAreKnown(`${title} ${detail}`, source.sentence)) return null;
  return {
    month,
    title,
    detail,
    source: source.ref,
    why: source.why,
    action: source.action,
    added: false,
  };
}

/** Room in its month, and its source not used before (routines: not before in that month). */
function fits(item: ActionPlanItem, kept: readonly ActionPlanItem[]): boolean {
  const inMonth = kept.filter((k) => k.month === item.month);
  const reused =
    item.why.kind === "routine"
      ? inMonth.some((k) => k.source === item.source)
      : kept.some((k) => k.source === item.source);
  return inMonth.length < ACTION_PLAN_LIMITS.perMonth && !reused;
}

/** The kept actions by month, every "fix first" finding included; fromModel counts the model's. */
export function verifyActionPlan(
  output: ActionPlanModelOutput,
  sources: readonly ActionPlanSource[],
): { items: ActionPlanItem[]; fromModel: number } {
  const byRef = new Map(sources.map((s) => [s.ref, s]));
  const kept = output.actions.reduce<ActionPlanItem[]>((acc, action) => {
    const item = toItem(action, byRef);
    return item !== null && fits(item, acc) ? [...acc, item] : acc;
  }, []);
  // A serious finding is never missing: month 1 may run past the cap for it.
  const added = sources.flatMap((s): ActionPlanItem[] =>
    s.added === null || kept.some((k) => k.source === s.ref)
      ? []
      : [
          {
            month: 1,
            ...s.added,
            source: s.ref,
            why: s.why,
            action: s.action,
            added: true,
          },
        ],
  );
  return {
    items: [...added, ...kept].sort((a, b) => a.month - b.month),
    fromModel: kept.length,
  };
}
