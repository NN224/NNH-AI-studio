"use client";

import { useMemo } from "react";
import { Star, Eye, Zap } from "lucide-react";
import { cn, formatLocaleNumber } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import { calculateHealthScore } from "@/lib/utils/health-score";
import type { LocationDetail } from "@/app/data/locations";
import type { PeriodComparison } from "@/lib/google/types/performance";

// ============================================================================
// Sub-components
// ============================================================================

function HealthCircle({ score }: { score: number }): React.JSX.Element {
  const circumference = 2 * Math.PI * 56;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-28 h-28 lg:w-32 lg:h-32 flex-shrink-0">
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx="50%"
          cy="50%"
          r="44%"
          stroke="currentColor"
          strokeWidth="8"
          fill="none"
          className="text-zinc-800"
        />
        <circle
          cx="50%"
          cy="50%"
          r="44%"
          stroke="url(#healthGrad)"
          strokeWidth="8"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-1000"
        />
        <defs>
          <linearGradient id="healthGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl lg:text-4xl font-extrabold text-white">
          {score}
        </span>
        <span className="text-[10px] text-zinc-500">Health Score</span>
      </div>
    </div>
  );
}

function MetricItem({
  icon: Icon,
  iconBg,
  iconColor,
  value,
  label,
  change,
}: {
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  value: string;
  label: string;
  change?: { value: number; isPositive: boolean } | null;
}): React.JSX.Element {
  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "w-10 h-10 lg:w-12 lg:h-12 rounded-xl flex items-center justify-center",
          iconBg,
        )}
      >
        <Icon className={cn("w-5 h-5 lg:w-6 lg:h-6", iconColor)} />
      </div>
      <div>
        <p className="text-xl lg:text-2xl font-bold text-white">{value}</p>
        <p className="text-xs text-zinc-500">
          {label}{" "}
          {change != null && change.value !== 0 && (
            <span
              className={
                change.isPositive ? "text-emerald-400" : "text-red-400"
              }
            >
              {change.isPositive ? "↑" : "↓"}
              {Math.abs(Math.round(change.value))}%
            </span>
          )}
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

interface BusinessHealthHeroProps {
  location: LocationDetail;
  comparison: PeriodComparison | null;
}

export function BusinessHealthHero({
  location,
  comparison,
}: BusinessHealthHeroProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const locale = useLocale();

  const { score, status } = useMemo(
    () => calculateHealthScore(location),
    [location],
  );

  const rating = location.averageRating
    ? parseFloat(location.averageRating)
    : 0;

  const totalViews = comparison?.currentPeriod.views.total ?? 0;
  const totalActions = comparison?.currentPeriod.actions.total ?? 0;
  const viewsChange = comparison?.changes.views.total ?? null;
  const actionsChange = comparison?.changes.actions.total ?? null;

  const statusConfig = {
    excellent: {
      label: t("health_excellent"),
      badge: "bg-emerald-500/20 border-emerald-500/30 text-emerald-400",
      border: "border-emerald-500/30",
      from: "from-emerald-500/10",
    },
    good: {
      label: t("health_good"),
      badge: "bg-blue-500/20 border-blue-500/30 text-blue-400",
      border: "border-blue-500/30",
      from: "from-blue-500/10",
    },
    needs_attention: {
      label: t("health_attention"),
      badge: "bg-amber-500/20 border-amber-500/30 text-amber-400",
      border: "border-amber-500/30",
      from: "from-amber-500/10",
    },
    critical: {
      label: t("health_critical"),
      badge: "bg-red-500/20 border-red-500/30 text-red-400",
      border: "border-red-500/30",
      from: "from-red-500/10",
    },
  };

  const config = statusConfig[status];

  return (
    <div
      className={cn(
        "bg-gradient-to-br via-zinc-900/50 to-zinc-900/50 border rounded-2xl p-5 lg:p-6 relative overflow-hidden",
        config.from,
        config.border,
      )}
    >
      {/* Background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl" />

      <div className="relative flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Status badge */}
          <div
            className={cn(
              "inline-flex items-center gap-2 px-3 py-1.5 border rounded-full mb-3",
              config.badge,
            )}
          >
            <span className="w-2 h-2 bg-current rounded-full animate-pulse" />
            <span className="text-sm font-medium">{config.label}</span>
          </div>

          {/* Headline */}
          <h2 className="text-lg lg:text-xl font-bold text-white mb-4">
            {t("health_headline_" + status)}
          </h2>

          {/* Key Metrics */}
          <div className="flex flex-wrap items-center gap-4 lg:gap-6">
            <MetricItem
              icon={Star}
              iconBg="bg-amber-500/20"
              iconColor="text-amber-400"
              value={rating > 0 ? rating.toFixed(1) : "—"}
              label={t("metric_rating")}
            />

            <div className="w-px h-10 bg-white/10 hidden lg:block" />

            <MetricItem
              icon={Eye}
              iconBg="bg-blue-500/20"
              iconColor="text-blue-400"
              value={
                totalViews > 0
                  ? formatLocaleNumber(totalViews, locale)
                  : "—"
              }
              label={t("metric_views")}
              change={
                viewsChange != null
                  ? { value: viewsChange, isPositive: viewsChange >= 0 }
                  : null
              }
            />

            <div className="w-px h-10 bg-white/10 hidden lg:block" />

            <MetricItem
              icon={Zap}
              iconBg="bg-emerald-500/20"
              iconColor="text-emerald-400"
              value={
                totalActions > 0
                  ? formatLocaleNumber(totalActions, locale)
                  : "—"
              }
              label={t("metric_actions")}
              change={
                actionsChange != null
                  ? { value: actionsChange, isPositive: actionsChange >= 0 }
                  : null
              }
            />
          </div>
        </div>

        {/* Health Score Circle */}
        <HealthCircle score={score} />
      </div>
    </div>
  );
}
