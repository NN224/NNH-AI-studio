"use client";

import { formatLocaleNumber } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import type { PeriodComparison } from "@/lib/google/types/performance";

// ============================================================================
// Types
// ============================================================================

interface ComparisonBoxProps {
  label: string;
  current: number;
  previous: number;
  change: number;
  locale: string;
  isRating?: boolean;
}

// ============================================================================
// Sub-components
// ============================================================================

function ComparisonBox({
  label,
  current,
  previous,
  change,
  locale,
  isRating = false,
}: ComparisonBoxProps): React.JSX.Element {
  const isPositive = change >= 0;
  // For rating, invert: a positive change means the rating went up = good
  const isGood = isRating ? change >= 0 : change >= 0;
  const maxVal = Math.max(current, previous, 1);
  const currentWidth = (current / maxVal) * 100;
  const previousWidth = (previous / maxVal) * 100;

  const formatValue = (val: number): string => {
    if (isRating) return val > 0 ? val.toFixed(1) : "—";
    return formatLocaleNumber(val, locale);
  };

  return (
    <div className="bg-zinc-800/50 rounded-xl p-4">
      <p className="text-zinc-500 text-xs mb-2">{label}</p>
      <div className="flex items-end justify-between mb-2">
        <div>
          <p className="text-xl font-bold text-white">{formatValue(current)}</p>
          <p className="text-xs text-zinc-600">{formatValue(previous)}</p>
        </div>
        {change !== 0 && (
          <span
            className={`text-xs font-medium ${isGood ? "text-emerald-400" : "text-red-400"}`}
          >
            {isPositive ? "+" : ""}
            {isRating ? change.toFixed(1) : `${Math.round(change)}%`}
          </span>
        )}
      </div>
      {/* Mini comparison bars */}
      <div className="space-y-1">
        <div
          className={`h-1.5 rounded-full transition-all duration-700 ${isGood ? "bg-brand" : "bg-red-500"}`}
          style={{ width: `${Math.max(currentWidth, 5)}%` }}
        />
        <div
          className="h-1.5 bg-zinc-600 rounded-full transition-all duration-700"
          style={{ width: `${Math.max(previousWidth, 5)}%` }}
        />
      </div>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

interface WeeklyComparisonProps {
  comparison: PeriodComparison | null;
  averageRating: number;
}

export function WeeklyComparison({
  comparison,
  averageRating,
}: WeeklyComparisonProps): React.JSX.Element | null {
  const t = useTranslations("overview_page");
  const locale = useLocale();

  if (!comparison) return null;

  const { currentPeriod, previousPeriod, changes } = comparison;

  // Calculate search views (search_desktop + search_mobile)
  const currentSearches =
    currentPeriod.views.search_desktop + currentPeriod.views.search_mobile;
  const previousSearches =
    previousPeriod.views.search_desktop + previousPeriod.views.search_mobile;
  const searchChange =
    previousSearches > 0
      ? ((currentSearches - previousSearches) / previousSearches) * 100
      : 0;

  // Rating doesn't come from performance API - we use location data
  // Previous rating not available, so we just show current
  const previousRating = averageRating; // Same since we don't have historical rating

  return (
    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-5 lg:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold text-sm">
          {t("weekly_comparison")}
        </h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-brand rounded-full" />
            {t("this_week")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-zinc-600 rounded-full" />
            {t("last_week")}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <ComparisonBox
          label={t("comp_views")}
          current={currentPeriod.views.total}
          previous={previousPeriod.views.total}
          change={changes.views.total}
          locale={locale}
        />
        <ComparisonBox
          label={t("comp_searches")}
          current={currentSearches}
          previous={previousSearches}
          change={searchChange}
          locale={locale}
        />
        <ComparisonBox
          label={t("comp_actions")}
          current={currentPeriod.actions.total}
          previous={previousPeriod.actions.total}
          change={changes.actions.total}
          locale={locale}
        />
        <ComparisonBox
          label={t("comp_rating")}
          current={averageRating}
          previous={previousRating}
          change={0}
          locale={locale}
          isRating
        />
      </div>
    </div>
  );
}
