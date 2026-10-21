"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/stats-cards.tsx
// Key metrics: Views, Calls, Direction requests, Website clicks (and Bookings when > 0)

import { useMemo, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion, useSpring, useTransform } from "framer-motion";
import {
  Eye,
  Phone,
  MapPin,
  Globe,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import type { QuickStats } from "@/app/actions/insights";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";

// ============================================================================
// Types
// ============================================================================

export interface MetricItem {
  total: number;
  trend?: number | null;
  trendDirection?: "up" | "down" | "stable";
}

export type ExtendedQuickStats = QuickStats & {
  website?: MetricItem;
  bookings?: MetricItem;
};

interface StatsCardsProps {
  stats: ExtendedQuickStats | null;
  performanceData?: CachedPerformanceMetrics | null;
  isLoading?: boolean;
  lastUpdatedAt?: Date | null;
  isRefreshing?: boolean;
}

type TrendDirection = "up" | "down" | "stable";

// ============================================================================
// Helper Components
// ============================================================================

/** Animated number counter with spring physics */
function AnimatedNumber({ value }: { value: number }): React.JSX.Element {
  const locale = useLocale();
  const spring = useSpring(0, {
    stiffness: 100,
    damping: 30,
  });

  const formatter = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  const display = useTransform(spring, (latest) =>
    formatter.format(Math.floor(latest)),
  );

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return (
    <motion.div className="text-xl sm:text-2xl lg:text-3xl font-bold mb-0.5 sm:mb-1">
      {display}
    </motion.div>
  );
}

function TrendBadge({
  value,
  direction,
}: {
  value: number | null;
  direction: TrendDirection;
}): React.JSX.Element {
  const t = useTranslations("insights");
  const tCommon = useTranslations("common");
  const isPositive = direction === "up";
  const isNegative = direction === "down";
  const isNeutral = direction === "stable";

  // null = no comparable previous period; never show a made-up 0%.
  if (value === null || !Number.isFinite(value)) {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-zinc-500/10 text-zinc-400 border-zinc-500/20 text-xs px-1.5 py-0.5"
      >
        <Minus className="h-3 w-3" aria-hidden="true" />
      </Badge>
    );
  }
  const displayValue = value.toFixed(0);

  const trendLabel = isPositive
    ? t("trend_increased")
    : isNegative
      ? t("trend_decreased")
      : t("trend_no_change");

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 text-xs px-1.5 py-0.5",
        isPositive &&
          "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
        isNegative && "bg-red-500/10 text-red-500 border-red-500/20",
        isNeutral && "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
      )}
      aria-label={t("trend_aria_label", {
        trend: trendLabel,
        value: displayValue,
      })}
    >
      {isPositive && <TrendingUp className="h-3 w-3" aria-hidden="true" />}
      {isNegative && <TrendingDown className="h-3 w-3" aria-hidden="true" />}
      {isNeutral && <Minus className="h-3 w-3" aria-hidden="true" />}
      {isPositive && "+"}
      {displayValue}%
    </Badge>
  );
}

function StatCardSkeleton(): React.JSX.Element {
  const tCommon = useTranslations("common");
  return (
    <Card
      className="relative overflow-hidden border-border"
      aria-busy="true"
      aria-label={tCommon("loading_statistic")}
    >
      <div
        className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-zinc-600 to-transparent bg-[length:200%_100%] animate-shimmer"
        aria-hidden="true"
      />
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between mb-3">
          <Skeleton className="w-9 h-9 rounded-lg" />
          <Skeleton className="w-14 h-5 rounded-md" />
        </div>
        <Skeleton className="h-8 w-20 mb-1" />
        <Skeleton className="h-4 w-24 mb-1" />
        <Skeleton className="h-3 w-32" />
      </CardContent>
    </Card>
  );
}

function StatCardPlaceholder({
  icon: Icon,
  label,
  explanation,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  explanation: string;
  hint: string;
}): React.JSX.Element {
  return (
    <Card className="relative overflow-hidden border-dashed border-border bg-white/5">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2 rounded-lg bg-white/5">
            <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
          </div>
          <Badge variant="outline" className="text-[11px] px-1.5 py-0.5">
            {hint}
          </Badge>
        </div>
        <div className="text-xl sm:text-2xl font-bold mb-1">—</div>
        <div className="text-sm font-medium text-muted-foreground truncate">
          {label}
        </div>
        <p className="text-xs text-muted-foreground/75 mt-0.5 leading-snug line-clamp-2">
          {explanation}
        </p>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function StatsCards({
  stats,
  performanceData,
  isLoading = false,
  lastUpdatedAt,
  isRefreshing = false,
}: StatsCardsProps): React.JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale();
  const formattedUpdatedAt = lastUpdatedAt
    ? lastUpdatedAt.toLocaleTimeString(locale, {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  const cards = useMemo(() => {
    if (stats === null && !performanceData) return [];

    // Views
    const viewsTotal = stats?.views.total ?? performanceData?.views.total ?? 0;
    const viewsTrend = stats?.views.trend ?? null;
    const viewsDirection = stats?.views.trendDirection ?? "stable";

    // Calls
    const callsTotal =
      stats?.calls.total ?? performanceData?.actions.calls ?? 0;
    const callsTrend = stats?.calls.trend ?? null;
    const callsDirection = stats?.calls.trendDirection ?? "stable";

    // Directions
    const directionsTotal =
      stats?.directions.total ?? performanceData?.actions.directions ?? 0;
    const directionsTrend = stats?.directions.trend ?? null;
    const directionsDirection = stats?.directions.trendDirection ?? "stable";

    // Website Clicks
    const websiteTotal =
      stats?.website?.total ?? performanceData?.actions.website ?? 0;
    const websiteTrend = stats?.website?.trend ?? null;
    const websiteDirection = stats?.website?.trendDirection ?? "stable";

    // Bookings (only when non-zero)
    const bookingsTotal =
      stats?.bookings?.total ?? performanceData?.actions.bookings ?? 0;
    const bookingsTrend = stats?.bookings?.trend ?? null;
    const bookingsDirection = stats?.bookings?.trendDirection ?? "stable";

    const baseCards = [
      {
        id: "views",
        icon: Eye,
        value: viewsTotal,
        trend: viewsTrend,
        trendDirection: viewsDirection,
        label: t("profile_views"),
        explanation: t("explanation_views"),
        color: "blue",
        bgClass: "bg-blue-500/10",
        iconClass: "text-blue-500",
        gradient: "via-blue-500",
      },
      {
        id: "calls",
        icon: Phone,
        value: callsTotal,
        trend: callsTrend,
        trendDirection: callsDirection,
        label: t("phone_calls"),
        explanation: t("explanation_calls"),
        color: "emerald",
        bgClass: "bg-emerald-500/10",
        iconClass: "text-emerald-500",
        gradient: "via-emerald-500",
      },
      {
        id: "directions",
        icon: MapPin,
        value: directionsTotal,
        trend: directionsTrend,
        trendDirection: directionsDirection,
        label: t("direction_requests"),
        explanation: t("explanation_directions"),
        color: "cyan",
        bgClass: "bg-cyan-500/10",
        iconClass: "text-cyan-500",
        gradient: "via-cyan-500",
      },
      {
        id: "website",
        icon: Globe,
        value: websiteTotal,
        trend: websiteTrend,
        trendDirection: websiteDirection,
        label: t("website_clicks"),
        explanation: t("explanation_website_clicks"),
        color: "purple",
        bgClass: "bg-purple-500/10",
        iconClass: "text-purple-500",
        gradient: "via-purple-500",
      },
    ];

    if (bookingsTotal > 0) {
      baseCards.push({
        id: "bookings",
        icon: CalendarDays,
        value: bookingsTotal,
        trend: bookingsTrend,
        trendDirection: bookingsDirection,
        label: t("bookings"),
        explanation: t("explanation_bookings"),
        color: "amber",
        bgClass: "bg-amber-500/10",
        iconClass: "text-amber-500",
        gradient: "via-amber-500",
      });
    }

    return baseCards;
  }, [stats, performanceData, t]);

  if (isLoading || (stats === null && !performanceData)) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-muted-foreground print:hidden">
          <span>{isLoading ? t("loading") : t("stats_unavailable")}</span>
          {formattedUpdatedAt !== null && (
            <span className="shrink-0">
              {t("last_updated_at", { time: formattedUpdatedAt })}
            </span>
          )}
        </div>
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[1, 2, 3, 4].map((i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <StatCardPlaceholder
              icon={Eye}
              label={t("profile_views")}
              explanation={t("explanation_views")}
              hint={t("stats_syncing")}
            />
            <StatCardPlaceholder
              icon={Phone}
              label={t("phone_calls")}
              explanation={t("explanation_calls")}
              hint={t("stats_syncing")}
            />
            <StatCardPlaceholder
              icon={MapPin}
              label={t("direction_requests")}
              explanation={t("explanation_directions")}
              hint={t("stats_syncing")}
            />
            <StatCardPlaceholder
              icon={Globe}
              label={t("website_clicks")}
              explanation={t("explanation_website_clicks")}
              hint={t("stats_syncing")}
            />
          </div>
        )}
      </div>
    );
  }

  const gridColsClass =
    cards.length > 4
      ? "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4"
      : "grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4";

  return (
    <div className="space-y-3 print:break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-muted-foreground print:hidden">
        <div className="flex items-center gap-2">
          <span>{t("stats_snapshot")}</span>
          {isRefreshing && (
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              {t("refreshing")}
            </span>
          )}
        </div>
        {formattedUpdatedAt !== null && (
          <span className="shrink-0">
            {t("last_updated_at", { time: formattedUpdatedAt })}
          </span>
        )}
      </div>
      <div className={gridColsClass}>
        {cards.map((card) => (
          <Card
            key={card.id}
            className="relative overflow-hidden border-border min-h-[130px] sm:min-h-[140px]"
          >
            <div
              className={cn(
                "absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent to-transparent",
                card.gradient,
              )}
            />
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start justify-between mb-3">
                <div className={cn("p-2 rounded-lg", card.bgClass)}>
                  <card.icon
                    className={cn("h-4 w-4 sm:h-5 sm:w-5", card.iconClass)}
                  />
                </div>
                <TrendBadge
                  value={card.trend}
                  direction={card.trendDirection}
                />
              </div>
              <AnimatedNumber value={card.value} />
              <div className="text-sm font-medium text-foreground truncate">
                {card.label}
              </div>
              <p
                className="text-xs text-muted-foreground mt-0.5 leading-snug line-clamp-2"
                title={card.explanation}
              >
                {card.explanation}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
