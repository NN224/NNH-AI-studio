// lib/overview/performance-series.ts
// Joins the two adjacent 7-day windows of a comparison into one daily series for the Overview chart.

import type { PeriodComparison } from "@/lib/google/types/performance";

export interface DailyPoint {
  date: string;
  views: number;
  actions: number;
}

export function buildDailySeries(comparison: PeriodComparison): DailyPoint[] {
  return [
    ...comparison.previousPeriod.dailyBreakdown,
    ...comparison.currentPeriod.dailyBreakdown,
  ]
    .map((d) => ({
      date: d.date,
      views: d.views.total,
      actions: d.actions.total,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
