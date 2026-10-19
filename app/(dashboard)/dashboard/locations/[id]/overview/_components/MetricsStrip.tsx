"use client";

/**
 * MetricsStrip — Horizontal metric pills with context
 *
 * Shows 4 key metrics in a compact horizontal strip.
 * Each metric shows: value, change %, previous week value.
 * Replaces the heavy WeeklyComparison grid.
 */

import { Eye, MousePointerClick, Search, Star } from "lucide-react";
import { cn, formatLocaleNumber } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import type { PeriodComparison } from "@/lib/google/types/performance";

// ============================================================================
// Sub-component
// ============================================================================

interface MetricPillProps {
  icon: React.ElementType;
  label: string;
  current: number;
  previous: number;
  change: number | null;
  locale: string;
  isRating?: boolean;
}

function MetricPill({
  icon: Icon,
  label,
  current,
  previous,
  change,
  locale,
  isRating = false,
}: MetricPillProps): React.JSX.Element {
  const t = useTranslations("narrative");

  const formatVal = (val: number): string => {
    if (isRating) return val > 0 ? val.toFixed(1) : "—";
    return val > 0 ? formatLocaleNumber(val, locale) : "—";
  };

  return (
    <div className="flex-1 min-w-0 bg-zinc-800/40 border border-white/5 rounded-xl p-3 lg:p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-zinc-500" />
        <span className="text-xs text-zinc-500 truncate">{label}</span>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-xl lg:text-2xl font-bold text-white font-mono tabular-nums">
          {formatVal(current)}
        </span>
        {!isRating &&
          (change === null ? (
            <span className="text-xs font-medium text-zinc-400">—</span>
          ) : change !== 0 ? (
            <span
              className={cn(
                "text-xs font-medium",
                change >= 0 ? "text-emerald-400" : "text-red-400",
              )}
            >
              {change >= 0 ? "↑" : "↓"} {Math.abs(Math.round(change))}%
            </span>
          ) : null)}
      </div>

      {previous > 0 && !isRating && (
        <p className="text-[11px] text-zinc-600 mt-1 font-mono">
          {formatVal(previous)} {t("last_week_short")}
        </p>
      )}
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

interface MetricsStripProps {
  comparison: PeriodComparison | null;
  averageRating: number;
}

export function MetricsStrip({
  comparison,
  averageRating,
}: MetricsStripProps): React.JSX.Element | null {
  const t = useTranslations("narrative");
  const locale = useLocale();

  if (!comparison) return null;

  const { currentPeriod, previousPeriod, changes } = comparison;

  const currentSearches =
    currentPeriod.views.search_desktop + currentPeriod.views.search_mobile;
  const previousSearches =
    previousPeriod.views.search_desktop + previousPeriod.views.search_mobile;
  const searchChange =
    previousSearches > 0
      ? ((currentSearches - previousSearches) / previousSearches) * 100
      : null;

  return (
    <div>
      {/* Period label */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs text-zinc-600">
          {t("compared_to_last_week")}
        </span>
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 lg:gap-3">
        <MetricPill
          icon={Eye}
          label={t("metric_views")}
          current={currentPeriod.views.total}
          previous={previousPeriod.views.total}
          change={changes.views.total}
          locale={locale}
        />
        <MetricPill
          icon={Search}
          label={t("metric_searches")}
          current={currentSearches}
          previous={previousSearches}
          change={searchChange}
          locale={locale}
        />
        <MetricPill
          icon={MousePointerClick}
          label={t("metric_actions")}
          current={currentPeriod.actions.total}
          previous={previousPeriod.actions.total}
          change={changes.actions.total}
          locale={locale}
        />
        <MetricPill
          icon={Star}
          label={t("metric_rating")}
          current={averageRating}
          previous={0}
          change={null}
          locale={locale}
          isRating
        />
      </div>
    </div>
  );
}
