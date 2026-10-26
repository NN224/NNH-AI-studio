// Glue between a loaded Performance result and the Overview reason logic.

import type { InsightsPerformanceResult } from "@/app/actions/insights";
import type { MetricsComparison } from "@/lib/overview/explain-metrics";

/** Null when the previous period is unknown, so no drop can be judged. */
export function toMetricsComparison(
  data: Pick<
    InsightsPerformanceResult,
    "views" | "actions" | "previousPeriod" | "changes"
  >,
): MetricsComparison | null {
  if (data.previousPeriod === undefined || data.changes === undefined) {
    return null;
  }
  return {
    currentPeriod: { views: data.views, actions: data.actions },
    previousPeriod: data.previousPeriod,
    changes: data.changes,
  };
}
