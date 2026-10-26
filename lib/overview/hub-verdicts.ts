// lib/overview/hub-verdicts.ts
// Pure verdict rules for the Overview summary hub (docs/decisions/2026-10-26-overview-is-a-summary-hub.md).

import type { AuditSignal } from "@/lib/audit/signals";

export type HubVerdict = "good" | "attention";

/** A post this old or newer keeps the Posts card green. */
const POSTS_GOOD_MAX_DAYS = 7;
/** Views falling by more than this many percent make Performance need attention. */
const VIEWS_DROP_LIMIT_PERCENT = 10;

export function reviewsVerdict(unreplied: number): HubVerdict {
  return unreplied > 0 ? "attention" : "good";
}

/** No known post date counts as stale. */
export function postsVerdict(daysSinceLastPost: number | null): HubVerdict {
  return daysSinceLastPost !== null && daysSinceLastPost <= POSTS_GOOD_MAX_DAYS
    ? "good"
    : "attention";
}

/** Green only when no important gap is open: the same rule as the Profile tab's verdict. */
export function profileVerdict(importantGaps: number): HubVerdict {
  return importantGaps === 0 ? "good" : "attention";
}

export function auditVerdict(signals: readonly AuditSignal[]): HubVerdict {
  return signals.some(
    (s) => s.severity === "critical" || s.severity === "warning",
  )
    ? "attention"
    : "good";
}

/** Unknown change (no data) is not a drop. */
export function performanceVerdict(viewsChangePct: number | null): HubVerdict {
  return viewsChangePct !== null && viewsChangePct < -VIEWS_DROP_LIMIT_PERCENT
    ? "attention"
    : "good";
}

export function summarizeVerdicts(verdicts: readonly HubVerdict[]): {
  needs: number;
  fine: number;
} {
  const needs = verdicts.filter((v) => v === "attention").length;
  return { needs, fine: verdicts.length - needs };
}

/** Share of reviews that have a reply, as a whole percent; null with no reviews. */
export function replyRatePercent(
  totalReviews: number,
  unreplied: number,
): number | null {
  if (totalReviews <= 0) {
    return null;
  }
  const replied = Math.max(0, totalReviews - unreplied);
  return Math.round((replied / totalReviews) * 100);
}

export type AssistantTopic =
  | "reply_low_star"
  | "reply_reviews"
  | "write_post"
  | "fill_profile"
  | "general";

interface AssistantFacts {
  unrepliedLowStar: number;
  unreplied: number;
  daysSinceLastPost: number | null;
  /** Important profile gaps; null when unknown. */
  profileGaps: number | null;
}

/** Picks what the assistant should offer, most urgent first. No AI call. */
export function pickAssistantTopic(facts: AssistantFacts): AssistantTopic {
  if (facts.unrepliedLowStar > 0) return "reply_low_star";
  if (facts.unreplied > 0) return "reply_reviews";
  if (postsVerdict(facts.daysSinceLastPost) === "attention")
    return "write_post";
  if (
    facts.profileGaps !== null &&
    profileVerdict(facts.profileGaps) === "attention"
  ) {
    return "fill_profile";
  }
  return "general";
}
