// lib/google/performance-summary.ts
// Pure helper for formatting and calculating performance summary metrics

import {
  comparableWindows,
  lastCompleteDate,
  trimTrailingUnpublished,
  percentChange,
  fillMissingDays,
  type DailyPoint,
} from "./performance-window";
import { formatDateString, type PeriodComparison } from "./types/performance";

export {
  comparableWindows,
  lastCompleteDate,
  trimTrailingUnpublished,
  percentChange,
  fillMissingDays,
  type DailyPoint,
};

export interface PerformanceMetricValue {
  total: number;
  changePercent: number | null;
}

export interface PerformanceSummaryData {
  profileViews: PerformanceMetricValue;
  searchViews: PerformanceMetricValue;
  mapsViews: PerformanceMetricValue;
  calls: PerformanceMetricValue;
  directionRequests: PerformanceMetricValue;
  websiteClicks: PerformanceMetricValue;
  currentPeriod: {
    start: string;
    end: string;
  };
  previousPeriod: {
    start: string;
    end: string;
  };
  note: string;
}

/**
 * Calculates totals and percent changes for key performance indicators
 * from a PeriodComparison object.
 */
export function calculatePerformanceSummary(
  comparison: PeriodComparison,
): PerformanceSummaryData {
  const current = comparison.currentPeriod;
  const previous = comparison.previousPeriod;

  // Search views: desktop + mobile
  const currentSearchViews =
    (current.views.search_desktop ?? 0) + (current.views.search_mobile ?? 0);
  const prevSearchViews =
    (previous.views.search_desktop ?? 0) + (previous.views.search_mobile ?? 0);

  // Maps views: desktop + mobile
  const currentMapsViews =
    (current.views.maps_desktop ?? 0) + (current.views.maps_mobile ?? 0);
  const prevMapsViews =
    (previous.views.maps_desktop ?? 0) + (previous.views.maps_mobile ?? 0);

  // Profile views: total
  const currentProfileViews = current.views.total ?? 0;
  const prevProfileViews = previous.views.total ?? 0;

  // Actions
  const currentCalls = current.actions.calls ?? 0;
  const prevCalls = previous.actions.calls ?? 0;

  const currentDirections = current.actions.directions ?? 0;
  const prevDirections = previous.actions.directions ?? 0;

  const currentWebsite = current.actions.website ?? 0;
  const prevWebsite = previous.actions.website ?? 0;

  return {
    profileViews: {
      total: currentProfileViews,
      changePercent: percentChange(currentProfileViews, prevProfileViews),
    },
    searchViews: {
      total: currentSearchViews,
      changePercent: percentChange(currentSearchViews, prevSearchViews),
    },
    mapsViews: {
      total: currentMapsViews,
      changePercent: percentChange(currentMapsViews, prevMapsViews),
    },
    calls: {
      total: currentCalls,
      changePercent: percentChange(currentCalls, prevCalls),
    },
    directionRequests: {
      total: currentDirections,
      changePercent: percentChange(currentDirections, prevDirections),
    },
    websiteClicks: {
      total: currentWebsite,
      changePercent: percentChange(currentWebsite, prevWebsite),
    },
    currentPeriod: {
      start: formatDateString(current.periodStart),
      end: formatDateString(current.periodEnd),
    },
    previousPeriod: {
      start: formatDateString(previous.periodStart),
      end: formatDateString(previous.periodEnd),
    },
    note: "Google Performance data lags by approximately 2 days.",
  };
}

/**
 * Calculate the number of days for an insights period identifier ('7d' | '30d' | '90d')
 */
export function getPeriodDays(period: string): number {
  if (period === "7d") return 7;
  if (period === "90d") return 90;
  return 30;
}

/**
 * Build comparison windows for a period given the last complete date.
 * Reuses comparableWindows from performance-window as the single source of window logic.
 */
export function getPerformancePeriodWindows(
  lastComplete: string,
  daysOrPeriod: number | string,
): {
  current: { start: string; end: string };
  previous: { start: string; end: string };
} {
  const days =
    typeof daysOrPeriod === "number" ? daysOrPeriod : getPeriodDays(daysOrPeriod);
  return comparableWindows(lastComplete, days);
}
