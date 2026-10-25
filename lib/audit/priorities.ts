// lib/audit/priorities.ts
// Ranks audit signals by urgency and business impact, mapping each to its fix destination.

import type { AuditSignal } from "@/lib/audit/signals";

export type PriorityAction =
  | "reply_negative"
  | "review_link"
  | "post"
  | "photos"
  | "profile"
  | "performance"
  | "reviews"
  | "reconnect";

/** The Overview queue shows the top priority plus two more; the rest sit behind "see all checks". */
export const VISIBLE_PRIORITIES = 3;

export interface Priority {
  signalId: string;
  severity: "critical" | "warning";
  action: PriorityAction;
  href: string;
  signal: AuditSignal;
}

/**
 * Business impact order within the same severity level.
 * Order: negative-unreplied, new-reviews-30d, last-sync, views-trend,
 * unreplied-reviews, average-rating, last-post, photo-count / last-photo,
 * hours-set, everything else.
 */
const BUSINESS_IMPACT_ORDER: Record<string, number> = {
  "negative-unreplied": 1,
  "new-reviews-30d": 2,
  "last-sync": 3,
  "views-trend": 4,
  "unreplied-reviews": 5,
  "average-rating": 6,
  "last-post": 7,
  "photo-count": 8,
  "last-photo": 8,
  "hours-set": 10,
};

const SEVERITY_ORDER: Record<"critical" | "warning", number> = {
  critical: 0,
  warning: 1,
};

function getActionAndHref(
  signalId: string,
  locationId: string,
): { action: PriorityAction; href: string } {
  const base = `/dashboard/locations/${locationId}`;

  switch (signalId) {
    case "negative-unreplied":
      return { action: "reply_negative", href: `${base}/reviews` };
    case "new-reviews-30d":
    case "review-count":
      return { action: "review_link", href: `${base}/reviews` };
    case "last-sync":
      return { action: "reconnect", href: "/dashboard/settings?tab=connected" };
    case "views-trend":
      return {
        action: "performance",
        href: `${base}/insights?tab=performance`,
      };
    case "unreplied-reviews":
    case "average-rating":
    case "negative-reviews":
      return { action: "reviews", href: `${base}/reviews` };
    case "last-post":
      return { action: "post", href: `${base}/posts` };
    case "photo-count":
    case "last-photo":
      return { action: "photos", href: `${base}/profile#photos` };
    case "hours-set":
      return { action: "profile", href: `${base}/profile#hours` };
    default:
      return { action: "profile", href: `${base}/profile` };
  }
}

/**
 * Filters for critical and warning signals, sorting critical before warning,
 * and within the same severity by business impact order.
 */
export function rankPriorities(
  signals: AuditSignal[],
  locationId: string,
): Priority[] {
  const eligible = signals.filter(
    (s): s is AuditSignal & { severity: "critical" | "warning" } =>
      s.severity === "critical" || s.severity === "warning",
  );

  const sorted = [...eligible].sort((a, b) => {
    const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sevDiff !== 0) {
      return sevDiff;
    }
    const rankA = BUSINESS_IMPACT_ORDER[a.id] ?? 999;
    const rankB = BUSINESS_IMPACT_ORDER[b.id] ?? 999;
    return rankA - rankB;
  });

  // Two checks that lead to the same fix (e.g. few reviews lately and few reviews overall)
  // are one thing to do: keep the most urgent.
  const seen = new Set<PriorityAction>();
  return sorted.flatMap((signal) => {
    const { action, href } = getActionAndHref(signal.id, locationId);
    if (seen.has(action)) return [];
    seen.add(action);
    return [
      {
        signalId: signal.id,
        severity: signal.severity,
        action,
        href,
        signal,
      },
    ];
  });
}
