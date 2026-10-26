// lib/overview/explain-metrics.ts
// Pure judgement for the Overview "How you're doing" card: pairs dropped 7-day
// metrics with a real cause from stored facts or audit signals, and never guesses.

import type { AuditSignal } from "@/lib/audit/signals";
import { percentChange } from "@/lib/google/performance-window";
import type {
  AggregatedMetrics,
  PeriodComparison,
} from "@/lib/google/types/performance";

/** What the judgement needs of a period comparison; any selected period (7, 30, 90 days) fits. */
export interface MetricsComparison {
  currentPeriod: Pick<AggregatedMetrics, "views" | "actions">;
  previousPeriod: Pick<AggregatedMetrics, "views" | "actions">;
  changes: PeriodComparison["changes"];
}

export type MetricKey = "views" | "searches" | "calls" | "directions";

export type MetricReasonKey =
  | "reason_no_post_days"
  | "reason_no_posts_yet"
  | "reason_posting_slowed"
  | "reason_new_low_star"
  | "reason_unreplied_low_star"
  | "reason_hours_missing"
  | "reason_phone_missing";

export type MetricActionLabelKey =
  | "action_post"
  | "action_reply_reviews"
  | "action_fix_hours"
  | "action_add_phone";

export interface OverviewFacts {
  locationId?: string;
  daysSinceLastPost: number | null;
  postsLast7: number;
  postsPrev7: number;
  newLowStarReviews7: number;
  unrepliedLowStar: number;
  hasPhone?: boolean;
}

export interface MetricReason {
  key: MetricReasonKey;
  values?: Record<string, number>;
}

interface MetricAction {
  labelKey: MetricActionLabelKey;
  href: string;
}

export interface ExplainedMetric {
  value: number | null;
  previous: number | null;
  changePct: number | null;
  reason?: MetricReason;
  action?: MetricAction;
}

export type ExplainedMetrics = Record<MetricKey, ExplainedMetric>;

interface Explanation {
  reason: MetricReason;
  action: MetricAction;
}

function isFailingSignal(
  signal: AuditSignal | undefined,
): signal is AuditSignal {
  if (signal === undefined) {
    return false;
  }
  return signal.severity === "critical" || signal.severity === "warning";
}

function normalizeChangePct(raw: number | null): number | null {
  if (raw === null || !Number.isFinite(raw)) {
    return null;
  }
  const rounded = Math.round(raw);
  return rounded === 0 ? 0 : rounded;
}

function buildLocationBaseHref(
  locationId: string | undefined,
  facts: OverviewFacts | null,
): string {
  const resolved = (locationId ?? facts?.locationId ?? "").trim();
  if (resolved === "") {
    return "";
  }
  return `/dashboard/locations/${encodeURIComponent(resolved)}`;
}

function pickPostingFromFacts(
  facts: OverviewFacts,
  action: MetricAction,
): Explanation | null {
  if (facts.daysSinceLastPost !== null && facts.daysSinceLastPost >= 7) {
    return {
      reason: {
        key: "reason_no_post_days",
        values: { days: facts.daysSinceLastPost },
      },
      action,
    };
  }
  if (facts.daysSinceLastPost === null && facts.postsLast7 === 0) {
    return { reason: { key: "reason_no_posts_yet" }, action };
  }
  if (facts.postsPrev7 > 0 && facts.postsLast7 < facts.postsPrev7) {
    return {
      reason: {
        key: "reason_posting_slowed",
        values: { current: facts.postsLast7, previous: facts.postsPrev7 },
      },
      action,
    };
  }
  return null;
}

function pickPostingExplanation(
  facts: OverviewFacts | null,
  auditSignals: readonly AuditSignal[],
  baseHref: string,
): Explanation | null {
  const action: MetricAction = {
    labelKey: "action_post",
    href: `${baseHref}/posts`,
  };
  if (facts !== null) {
    return pickPostingFromFacts(facts, action);
  }
  const lastPost = auditSignals.find((s) => s.id === "last-post");
  if (!isFailingSignal(lastPost)) {
    return null;
  }
  if (lastPost.daysSince !== null && lastPost.daysSince >= 7) {
    return {
      reason: {
        key: "reason_no_post_days",
        values: { days: lastPost.daysSince },
      },
      action,
    };
  }
  return lastPost.daysSince === null
    ? { reason: { key: "reason_no_posts_yet" }, action }
    : null;
}

function pickNewLowStarExplanation(
  facts: OverviewFacts | null,
  baseHref: string,
): Explanation | null {
  if (facts === null || facts.newLowStarReviews7 <= 0) {
    return null;
  }
  return {
    reason: {
      key: "reason_new_low_star",
      values: { count: facts.newLowStarReviews7 },
    },
    action: {
      labelKey: "action_reply_reviews",
      href: `${baseHref}/reviews`,
    },
  };
}

function pickUnrepliedLowStarExplanation(
  facts: OverviewFacts | null,
  auditSignals: readonly AuditSignal[],
  baseHref: string,
): Explanation | null {
  const action: MetricAction = {
    labelKey: "action_reply_reviews",
    href: `${baseHref}/reviews`,
  };

  if (facts !== null && facts.unrepliedLowStar > 0) {
    return {
      reason: {
        key: "reason_unreplied_low_star",
        values: { count: facts.unrepliedLowStar },
      },
      action,
    };
  }

  const negSignal = auditSignals.find((s) => s.id === "negative-unreplied");
  if (
    isFailingSignal(negSignal) &&
    negSignal.value !== null &&
    negSignal.value > 0
  ) {
    return {
      reason: {
        key: "reason_unreplied_low_star",
        values: { count: negSignal.value },
      },
      action,
    };
  }
  return null;
}

function pickHoursExplanation(
  auditSignals: readonly AuditSignal[],
  baseHref: string,
): Explanation | null {
  const hoursSignal = auditSignals.find((s) => s.id === "hours-set");
  if (!isFailingSignal(hoursSignal)) {
    return null;
  }
  return {
    reason: { key: "reason_hours_missing" },
    action: {
      labelKey: "action_fix_hours",
      href: `${baseHref}/profile#hours`,
    },
  };
}

function pickPhoneExplanation(
  facts: OverviewFacts | null,
  baseHref: string,
): Explanation | null {
  if (facts?.hasPhone !== false) {
    return null;
  }
  return {
    reason: { key: "reason_phone_missing" },
    action: {
      labelKey: "action_add_phone",
      href: `${baseHref}/profile#basic-info`,
    },
  };
}

function buildExplainedMetric(
  value: number | null,
  previous: number | null,
  rawChangePct: number | null,
  candidates: ReadonlyArray<Explanation | null>,
): ExplainedMetric {
  const changePct = normalizeChangePct(rawChangePct);
  const dropped =
    value !== null &&
    previous !== null &&
    value < previous &&
    changePct !== null &&
    changePct < 0;

  if (!dropped) {
    return { value, previous, changePct };
  }

  const chosen = candidates.find((item) => item !== null) ?? null;
  if (chosen === null) {
    return { value, previous, changePct };
  }

  return {
    value,
    previous,
    changePct,
    reason: chosen.reason,
    action: chosen.action,
  };
}

const EMPTY_EXPLAINED_METRICS: ExplainedMetrics = {
  views: { value: null, previous: null, changePct: null },
  searches: { value: null, previous: null, changePct: null },
  calls: { value: null, previous: null, changePct: null },
  directions: { value: null, previous: null, changePct: null },
};

/**
 * Pairs performance numbers of a period (views, searches, calls, directions) with a
 * concrete explanation and destination link only when a metric dropped and the
 * location's real facts or audit signals explain the drop.
 */
export function explainMetrics(
  comparison: MetricsComparison | null,
  facts: OverviewFacts | null,
  auditSignals: readonly AuditSignal[],
  locationId?: string,
): ExplainedMetrics {
  if (comparison === null) {
    return {
      views: { ...EMPTY_EXPLAINED_METRICS.views },
      searches: { ...EMPTY_EXPLAINED_METRICS.searches },
      calls: { ...EMPTY_EXPLAINED_METRICS.calls },
      directions: { ...EMPTY_EXPLAINED_METRICS.directions },
    };
  }

  const baseHref = buildLocationBaseHref(locationId, facts);
  const posting = pickPostingExplanation(facts, auditSignals, baseHref);
  const newLowStar = pickNewLowStarExplanation(facts, baseHref);
  const unrepliedLow = pickUnrepliedLowStarExplanation(
    facts,
    auditSignals,
    baseHref,
  );
  const hours = pickHoursExplanation(auditSignals, baseHref);
  const phone = pickPhoneExplanation(facts, baseHref);

  const { views: curViews, actions: curActions } = comparison.currentPeriod;
  const { views: prevViews, actions: prevActions } = comparison.previousPeriod;
  const curSearches = curViews.search_desktop + curViews.search_mobile;
  const prevSearches = prevViews.search_desktop + prevViews.search_mobile;

  return {
    views: buildExplainedMetric(
      curViews.total,
      prevViews.total,
      comparison.changes.views.total,
      [posting, newLowStar, hours],
    ),
    searches: buildExplainedMetric(
      curSearches,
      prevSearches,
      percentChange(curSearches, prevSearches),
      [posting, newLowStar, hours],
    ),
    calls: buildExplainedMetric(
      curActions.calls,
      prevActions.calls,
      comparison.changes.actions.calls,
      [phone, hours, newLowStar, unrepliedLow],
    ),
    directions: buildExplainedMetric(
      curActions.directions,
      prevActions.directions,
      comparison.changes.actions.directions,
      [hours, newLowStar, unrepliedLow],
    ),
  };
}
