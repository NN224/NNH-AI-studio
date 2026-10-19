"use client";

/**
 * MetricsStrip — Horizontal metric pills with context
 *
 * Shows 4 key metrics in a compact horizontal strip:
 * - Profile views
 * - Search appearances
 * - Total actions
 * - Direction requests (or Calls)
 */

import {
  Eye,
  MousePointerClick,
  Navigation,
  Phone,
  Search,
} from "lucide-react";
import { cn, formatLocaleNumber } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import type { PeriodComparison } from "@/lib/google/types/performance";

// ============================================================================
// Sub-component
// ============================================================================

interface MetricPillProps {
  icon: React.ElementType;
  label: string;
  current: number | null | undefined;
  previous?: number | null;
  change: number | null;
  locale: string;
}

function MetricPill({
  icon: Icon,
  label,
  current,
  previous,
  change,
  locale,
}: MetricPillProps): React.JSX.Element {
  const t = useTranslations("narrative");

  const formatVal = (val: number | null | undefined): string => {
    if (val === null || val === undefined) return "—";
    return formatLocaleNumber(val, locale);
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
        {change === null ? (
          <span className="text-xs font-medium text-zinc-500">—</span>
        ) : change !== 0 ? (
          <span
            className={cn(
              "text-xs font-medium",
              change >= 0 ? "text-emerald-400" : "text-red-400",
            )}
          >
            {change >= 0 ? "↑" : "↓"} {Math.abs(Math.round(change))}%
          </span>
        ) : (
          <span className="text-xs font-medium text-zinc-500">0%</span>
        )}
      </div>

      {previous !== null && previous !== undefined && (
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
  averageRating?: number;
}

export function MetricsStrip({
  comparison,
}: MetricsStripProps): React.JSX.Element {
  const t = useTranslations("narrative");
  const locale = useLocale();

  const currentPeriod = comparison?.currentPeriod;
  const previousPeriod = comparison?.previousPeriod;
  const changes = comparison?.changes;

  const currentSearches = currentPeriod
    ? currentPeriod.views.search_desktop + currentPeriod.views.search_mobile
    : null;
  const previousSearches = previousPeriod
    ? previousPeriod.views.search_desktop + previousPeriod.views.search_mobile
    : null;
  const searchChange =
    previousSearches !== null &&
    previousSearches > 0 &&
    currentSearches !== null
      ? ((currentSearches - previousSearches) / previousSearches) * 100
      : null;

  // Use Direction requests if comparison has directions, otherwise Calls
  const hasDirections =
    comparison !== null &&
    (currentPeriod?.actions.directions !== undefined ||
      previousPeriod?.actions.directions !== undefined) &&
    ((currentPeriod?.actions.directions ?? 0) > 0 ||
      (previousPeriod?.actions.directions ?? 0) > 0 ||
      (currentPeriod?.actions.calls ?? 0) === 0);

  const fourthMetric = hasDirections
    ? {
        label: t("metric_directions"),
        icon: Navigation,
        current: currentPeriod?.actions.directions ?? null,
        previous: previousPeriod?.actions.directions ?? null,
        change: changes?.actions.directions ?? null,
      }
    : {
        label: t("metric_calls"),
        icon: Phone,
        current: currentPeriod?.actions.calls ?? null,
        previous: previousPeriod?.actions.calls ?? null,
        change: changes?.actions.calls ?? null,
      };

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
          current={currentPeriod?.views.total ?? null}
          previous={previousPeriod?.views.total ?? null}
          change={changes?.views.total ?? null}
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
          current={currentPeriod?.actions.total ?? null}
          previous={previousPeriod?.actions.total ?? null}
          change={changes?.actions.total ?? null}
          locale={locale}
        />
        <MetricPill
          icon={fourthMetric.icon}
          label={fourthMetric.label}
          current={fourthMetric.current}
          previous={fourthMetric.previous}
          change={fourthMetric.change}
          locale={locale}
        />
      </div>

      {/* When comparison is null, display a one-line note */}
      {comparison === null && (
        <p className="text-xs text-zinc-500 mt-2">{t("metrics_sync_note")}</p>
      )}
    </div>
  );
}
