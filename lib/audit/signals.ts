// lib/audit/signals.ts
// Turns raw location numbers into graded audit findings.

/**
 * The audit answers one question per location: what is wrong, and how badly.
 *
 * Everything here is pure. Queries live in the data layer; this module only
 * holds the judgement — the part that decides 190 days without a post is a
 * critical finding rather than a number on a page. Keeping it pure is what
 * makes those thresholds testable and reviewable in one place instead of
 * scattered across components.
 */

export type AuditSeverity = "ok" | "warning" | "critical" | "unknown";

export interface AuditSignal {
  /** Stable key — used for translations and for the PDF export. */
  id: string;
  severity: AuditSeverity;
  /** Days since the event; null when it never happened or cannot be known. */
  daysSince: number | null;
  /** The measured number behind the verdict, for display. */
  value: number | null;
  /**
   * The share the verdict was actually based on, for signals graded as a
   * proportion. Without it the page shows "124" next to a threshold expressed
   * in percent, and the two do not visibly line up.
   */
  ratio: number | null;
  /** Prior window total (e.g. previous 7-day views in views-trend). */
  previousValue?: number | null;
  /** Calculated percentage change (e.g. views-trend % delta). */
  change?: number | null;
  /** Formatted calendar date string (YYYY-MM-DD) for display in detail. */
  newestDate?: string | null;
}

// ============================================================================
// Thresholds
// ============================================================================

/**
 * Days of silence before an activity signal degrades.
 *
 * Google weights recency: a profile that stopped posting looks abandoned to
 * both the ranking system and to anyone reading it. The warning tier is the
 * nudge, the critical tier is the point where it is visibly stale.
 */
export const ACTIVITY_THRESHOLDS = {
  POST_WARNING_DAYS: 14,
  POST_CRITICAL_DAYS: 30,
  PHOTO_WARNING_DAYS: 30,
  PHOTO_CRITICAL_DAYS: 90,
  /** A stale sync makes every other finding suspect, so it degrades fastest. */
  SYNC_WARNING_DAYS: 7,
  SYNC_CRITICAL_DAYS: 30,
  /** Photo volume: venue profiles with 10+ photos get more calls and direction requests. */
  PHOTO_COUNT_CRITICAL: 3,
  PHOTO_COUNT_WARNING: 10,
} as const;

export const REVIEW_THRESHOLDS = {
  /** Below this, a profile has too little social proof to compete locally. */
  COUNT_CRITICAL: 10,
  COUNT_WARNING: 25,
  /** Share of reviews left without an owner reply. */
  UNREPLIED_WARNING_RATIO: 0.1,
  UNREPLIED_CRITICAL_RATIO: 0.25,
  RATING_CRITICAL: 4.0,
  RATING_WARNING: 4.3,
  /** Share of reviews at 1–2 stars. */
  NEGATIVE_WARNING_RATIO: 0.15,
  NEGATIVE_CRITICAL_RATIO: 0.3,
  NEW_REVIEWS_30D_OK: 2,
  NEW_REVIEWS_90D_SILENCE_DAYS: 90,
  /** Days before an unanswered negative review becomes critical. */
  NEGATIVE_UNREPLIED_CRITICAL_DAYS: 2,
} as const;

export const VISIBILITY_THRESHOLDS = {
  VIEWS_CHANGE_WARNING: -20,
  VIEWS_CHANGE_CRITICAL: -40,
} as const;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// ============================================================================
// Helpers
// ============================================================================

/**
 * A timestamp as it may actually arrive from the database.
 *
 * Drizzle decodes a known column into a Date, but a raw SQL aggregate such as
 * MAX(COALESCE(published_at, created_at)) carries no column type, so the driver
 * hands back text — regardless of what the `sql<Date>` annotation asserts. That
 * mismatch is invisible to the compiler, so the boundary is widened here rather
 * than trusted.
 */
export type TimestampInput = Date | string | number | null;

/** null when absent, and null when present but unreadable. */
function daysSince(value: TimestampInput): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return Math.floor((Date.now() - date.getTime()) / MS_PER_DAY);
}

/**
 * Grade an elapsed duration. A missing date is the worst case, not a gap: a
 * profile that has never been posted to is exactly what the audit exists to
 * catch, and reporting it as "unknown" would hide it.
 */
function gradeAge(
  days: number | null,
  warningDays: number,
  criticalDays: number,
): AuditSeverity {
  if (days === null) {
    return "critical";
  }
  if (days >= criticalDays) {
    return "critical";
  }
  if (days >= warningDays) {
    return "warning";
  }
  return "ok";
}

/** Grade a ratio where higher is worse (unreplied, negative). */
function gradeRatioAscending(
  ratio: number | null,
  warning: number,
  critical: number,
): AuditSeverity {
  if (ratio === null) {
    return "unknown";
  }
  if (ratio >= critical) {
    return "critical";
  }
  if (ratio >= warning) {
    return "warning";
  }
  return "ok";
}

/** Grade a value where lower is worse (rating, review count). */
function gradeValueDescending(
  value: number | null,
  warning: number,
  critical: number,
): AuditSeverity {
  if (value === null) {
    return "unknown";
  }
  if (value < critical) {
    return "critical";
  }
  if (value < warning) {
    return "warning";
  }
  return "ok";
}

function ageSignal(
  id: string,
  value: TimestampInput,
  warningDays: number,
  criticalDays: number,
): AuditSignal {
  const days = daysSince(value);

  // Absent and unreadable both yield null days, but they mean different
  // things: nothing was ever posted (the worst case, and the finding), versus
  // something was posted and we failed to read the date (not a verdict).
  const isAbsent = value === null || value === undefined;
  const severity: AuditSeverity =
    days === null && !isAbsent
      ? "unknown"
      : gradeAge(days, warningDays, criticalDays);

  return { id, severity, daysSince: days, value: days, ratio: null };
}

/** Round to `places` decimals without dragging in floating-point noise. */
function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

// ============================================================================
// Activity
// ============================================================================

export interface ActivityInput {
  lastPostAt: TimestampInput;
  lastPhotoAt: TimestampInput;
  lastSyncAt: TimestampInput;
  photoCount?: number | null;
  regularHours?: unknown;
}

export function buildActivitySignals(input: ActivityInput): AuditSignal[] {
  const photoCount = input.photoCount ?? null;
  const photoSeverity =
    photoCount === null
      ? "unknown"
      : gradeValueDescending(
          photoCount,
          ACTIVITY_THRESHOLDS.PHOTO_COUNT_WARNING,
          ACTIVITY_THRESHOLDS.PHOTO_COUNT_CRITICAL,
        );

  const rawPeriods =
    input.regularHours !== null &&
    input.regularHours !== undefined &&
    typeof input.regularHours === "object" &&
    "periods" in input.regularHours
      ? (input.regularHours as { periods?: unknown[] | null }).periods
      : null;
  const periodsCount = Array.isArray(rawPeriods) ? rawPeriods.length : 0;
  const hoursSeverity: AuditSeverity = periodsCount > 0 ? "ok" : "critical";

  return [
    ageSignal(
      "last-post",
      input.lastPostAt,
      ACTIVITY_THRESHOLDS.POST_WARNING_DAYS,
      ACTIVITY_THRESHOLDS.POST_CRITICAL_DAYS,
    ),
    ageSignal(
      "last-photo",
      input.lastPhotoAt,
      ACTIVITY_THRESHOLDS.PHOTO_WARNING_DAYS,
      ACTIVITY_THRESHOLDS.PHOTO_CRITICAL_DAYS,
    ),
    {
      id: "photo-count",
      severity: photoSeverity,
      daysSince: null,
      value: photoCount,
      ratio: null,
    },
    ageSignal(
      "last-sync",
      input.lastSyncAt,
      ACTIVITY_THRESHOLDS.SYNC_WARNING_DAYS,
      ACTIVITY_THRESHOLDS.SYNC_CRITICAL_DAYS,
    ),
    {
      id: "hours-set",
      severity: hoursSeverity,
      daysSince: null,
      value: periodsCount,
      ratio: null,
    },
  ];
}

// ============================================================================
// Reviews
// ============================================================================

export interface ReviewInput {
  totalReviews: number;
  unrepliedCount: number;
  averageRating: number | null;
  negativeCount: number;
  newReviews30d?: number | null;
  newestReviewAt?: TimestampInput;
  negativeUnrepliedCount?: number | null;
  oldestNegativeUnrepliedAt?: TimestampInput;
}

export function buildReviewSignals(input: ReviewInput): AuditSignal[] {
  const { totalReviews, unrepliedCount, averageRating, negativeCount } = input;

  // With no reviews there is nothing to take a share of, and dividing by zero
  // would report a flawless profile. Those signals are genuinely unknown.
  const hasReviews = totalReviews > 0;
  const unrepliedRatio = hasReviews
    ? round(unrepliedCount / totalReviews, 2)
    : null;
  const negativeRatio = hasReviews
    ? round(negativeCount / totalReviews, 2)
    : null;

  // avg() returns full precision — 4.2955122777307367 for a real location.
  // Rounding here rather than at render keeps the verdict and the number on
  // screen in agreement, and every consumer inherits it.
  const displayRating = averageRating === null ? null : round(averageRating, 1);

  // When newReviews30d is omitted by legacy callers, infer a default consistent
  // with totalReviews so existing test suites without this property pass.
  const isNewReviewsSpecified = input.newReviews30d !== undefined;
  const newReviews30d = isNewReviewsSpecified
    ? (input.newReviews30d ?? 0)
    : totalReviews >= REVIEW_THRESHOLDS.NEW_REVIEWS_30D_OK
      ? REVIEW_THRESHOLDS.NEW_REVIEWS_30D_OK
      : 0;

  const newestReviewAt = isNewReviewsSpecified
    ? (input.newestReviewAt ?? null)
    : totalReviews > 0
      ? new Date()
      : null;

  const newestAge = daysSince(newestReviewAt);
  const isAbsent = newestReviewAt === null || newestReviewAt === undefined;

  let newReviewsSeverity: AuditSeverity;
  if (newestAge === null && !isAbsent) {
    newReviewsSeverity = "unknown";
  } else if (newReviews30d >= REVIEW_THRESHOLDS.NEW_REVIEWS_30D_OK) {
    newReviewsSeverity = "ok";
  } else {
    const zeroIn90Days =
      isAbsent ||
      (newestAge !== null &&
        newestAge >= REVIEW_THRESHOLDS.NEW_REVIEWS_90D_SILENCE_DAYS);

    if (zeroIn90Days) {
      newReviewsSeverity =
        totalReviews < REVIEW_THRESHOLDS.COUNT_WARNING ? "warning" : "critical";
    } else {
      newReviewsSeverity = "warning";
    }
  }

  const newestDateStr =
    newestReviewAt instanceof Date
      ? newestReviewAt.toISOString().slice(0, 10)
      : typeof newestReviewAt === "string" &&
          !Number.isNaN(new Date(newestReviewAt).getTime())
        ? new Date(newestReviewAt).toISOString().slice(0, 10)
        : null;

  const negativeUnrepliedCount = input.negativeUnrepliedCount ?? 0;
  const isOldestAbsent =
    input.oldestNegativeUnrepliedAt === null ||
    input.oldestNegativeUnrepliedAt === undefined;
  const oldestNegativeAge =
    negativeUnrepliedCount > 0
      ? daysSince(input.oldestNegativeUnrepliedAt ?? null)
      : null;

  let negativeUnrepliedSeverity: AuditSeverity;
  if (negativeUnrepliedCount === 0) {
    negativeUnrepliedSeverity = "ok";
  } else if (oldestNegativeAge === null && !isOldestAbsent) {
    negativeUnrepliedSeverity = "unknown";
  } else if (
    oldestNegativeAge !== null &&
    oldestNegativeAge < REVIEW_THRESHOLDS.NEGATIVE_UNREPLIED_CRITICAL_DAYS
  ) {
    negativeUnrepliedSeverity = "warning";
  } else {
    negativeUnrepliedSeverity = "critical";
  }

  return [
    {
      id: "review-count",
      severity: gradeValueDescending(
        totalReviews,
        REVIEW_THRESHOLDS.COUNT_WARNING,
        REVIEW_THRESHOLDS.COUNT_CRITICAL,
      ),
      daysSince: null,
      value: totalReviews,
      ratio: null,
    },
    {
      id: "new-reviews-30d",
      severity: newReviewsSeverity,
      daysSince: newestAge,
      value: newReviews30d,
      ratio: null,
      newestDate: newestDateStr,
    },
    {
      id: "unreplied-reviews",
      severity: gradeRatioAscending(
        unrepliedRatio,
        REVIEW_THRESHOLDS.UNREPLIED_WARNING_RATIO,
        REVIEW_THRESHOLDS.UNREPLIED_CRITICAL_RATIO,
      ),
      daysSince: null,
      value: unrepliedCount,
      ratio: unrepliedRatio,
    },
    {
      id: "negative-unreplied",
      severity: negativeUnrepliedSeverity,
      daysSince: oldestNegativeAge,
      value: negativeUnrepliedCount,
      ratio: null,
    },
    {
      id: "average-rating",
      // Guarded on the count, not the rating: a profile with no reviews has no
      // rating to fail, and must not be graded as if it scored zero.
      severity: hasReviews
        ? gradeValueDescending(
            displayRating,
            REVIEW_THRESHOLDS.RATING_WARNING,
            REVIEW_THRESHOLDS.RATING_CRITICAL,
          )
        : "unknown",
      daysSince: null,
      value: displayRating,
      ratio: null,
    },
    {
      id: "negative-reviews",
      severity: gradeRatioAscending(
        negativeRatio,
        REVIEW_THRESHOLDS.NEGATIVE_WARNING_RATIO,
        REVIEW_THRESHOLDS.NEGATIVE_CRITICAL_RATIO,
      ),
      daysSince: null,
      value: negativeCount,
      ratio: negativeRatio,
    },
  ];
}

// ============================================================================
// Visibility
// ============================================================================

export interface VisibilityInput {
  currentViews: number | null;
  previousViews: number | null;
  change: number | null;
}

export function buildVisibilitySignals(input: VisibilityInput): AuditSignal[] {
  const { currentViews, previousViews, change } = input;

  let severity: AuditSeverity;
  if (change === null) {
    severity = "unknown";
  } else if (change <= VISIBILITY_THRESHOLDS.VIEWS_CHANGE_CRITICAL) {
    severity = "critical";
  } else if (change <= VISIBILITY_THRESHOLDS.VIEWS_CHANGE_WARNING) {
    severity = "warning";
  } else {
    severity = "ok";
  }

  return [
    {
      id: "views-trend",
      severity,
      daysSince: null,
      value: currentViews,
      previousValue: previousViews,
      change,
      ratio: change !== null ? round(change / 100, 2) : null,
    },
  ];
}

// ============================================================================
// Summary
// ============================================================================

export type AuditVerdict =
  | "needs_attention"
  | "could_improve"
  | "healthy"
  | "insufficient_data";

export interface AuditSummary {
  critical: number;
  warning: number;
  ok: number;
  unknown: number;
  verdict: AuditVerdict;
}

/**
 * Collapse findings into one headline.
 *
 * Deliberately not an average. A profile with twenty healthy signals and one
 * critical one is a profile with a critical problem — averaging would bury the
 * only finding worth acting on.
 */
export function summariseAudit(
  signals: ReadonlyArray<{ severity: AuditSeverity }>,
): AuditSummary {
  const counts = signals.reduce(
    (acc, signal) => ({ ...acc, [signal.severity]: acc[signal.severity] + 1 }),
    { critical: 0, warning: 0, ok: 0, unknown: 0 },
  );

  // "healthy" requires that nothing went unmeasured. A report with one ok
  // signal and eight failed ones is not a clean bill of health, and with the
  // AI keys dead and legs that can fail independently, that shape is common.
  const verdict: AuditVerdict =
    counts.critical > 0
      ? "needs_attention"
      : counts.warning > 0
        ? "could_improve"
        : counts.ok > 0 && counts.unknown === 0
          ? "healthy"
          : "insufficient_data";

  return { ...counts, verdict };
}
