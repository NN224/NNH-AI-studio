"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/stats-cards.tsx
// Stats cards grid showing key metrics: Views, Actions, Calls, Directions

import { useMemo, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion, useSpring, useTransform } from "framer-motion";
import {
  Eye,
  Zap,
  Phone,
  MapPin,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import type { QuickStats } from "@/app/actions/insights";

// ============================================================================
// Types
// ============================================================================

interface StatsCardsProps {
  stats: QuickStats | null;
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

  // Use consistent Intl.NumberFormat with app locale to avoid hydration mismatches
  const formatter = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  const display = useTransform(spring, (latest) =>
    formatter.format(Math.floor(latest)),
  );

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return (
    <motion.div className="text-2xl sm:text-3xl font-bold mb-1">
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
  const isPositive = direction === "up";
  const isNegative = direction === "down";
  const isNeutral = direction === "stable";

  // null = no comparable previous period; never show a made-up 0%.
  if (value === null || !Number.isFinite(value)) {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-zinc-500/10 text-zinc-400 border-zinc-500/20"
      >
        <Minus className="h-3 w-3" aria-hidden="true" />
      </Badge>
    );
  }
  const displayValue = value.toFixed(0);

  // Build aria-label for accessibility using translations
  const trendLabel = isPositive
    ? t("trend_increased")
    : isNegative
      ? t("trend_decreased")
      : t("trend_no_change");

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1",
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
  return (
    <Card
      className="relative overflow-hidden"
      aria-busy="true"
      aria-label="Loading statistic"
    >
      {/* Animated shimmer gradient line */}
      <div
        className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-zinc-600 to-transparent bg-[length:200%_100%] animate-shimmer"
        aria-hidden="true"
      />

      <CardContent className="pt-6">
        {/* Icon and trend badge */}
        <div className="flex items-start justify-between mb-4">
          <Skeleton className="w-10 h-10 rounded-lg" />
          <Skeleton className="w-16 h-6 rounded-md" />
        </div>

        {/* Value - matches text-3xl size */}
        <Skeleton className="h-9 w-24 mb-1" />

        {/* Label - matches text-sm size */}
        <Skeleton className="h-4 w-20" />
      </CardContent>
    </Card>
  );
}

function StatCardPlaceholder({
  icon: Icon,
  label,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  hint: string;
}): React.JSX.Element {
  return (
    <Card className="relative overflow-hidden border-dashed border-orange-500 bg-white/5">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between mb-4">
          <div className="p-2.5 rounded-lg bg-white/5">
            <Icon className="h-5 w-5 text-muted-foreground" />
          </div>
          <Badge variant="outline" className="text-xs">
            {hint}
          </Badge>
        </div>
        <div className="text-3xl font-bold mb-1">—</div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function StatsCards({
  stats,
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

  // Memoize cards array to prevent recreation on every render
  const cards = useMemo(() => {
    if (stats === null) return [];

    return [
      {
        id: "views",
        icon: Eye,
        value: stats.views.total,
        trend: stats.views.trend,
        trendDirection: stats.views.trendDirection,
        label: t("profile_views"),
        color: "blue" as const,
        gradient: "via-blue-500",
      },
      {
        id: "actions",
        icon: Zap,
        value: stats.actions.total,
        trend: stats.actions.trend,
        trendDirection: stats.actions.trendDirection,
        label: t("total_actions"),
        color: "purple" as const,
        gradient: "via-purple-500",
      },
      {
        id: "calls",
        icon: Phone,
        value: stats.calls.total,
        trend: stats.calls.trend,
        trendDirection: stats.calls.trendDirection,
        label: t("phone_calls"),
        color: "orange" as const,
        gradient: "via-orange-500",
      },
      {
        id: "directions",
        icon: MapPin,
        value: stats.directions.total,
        trend: stats.directions.trend,
        trendDirection: stats.directions.trendDirection,
        label: t("direction_requests"),
        color: "emerald" as const,
        gradient: "via-emerald-500",
      },
    ];
  }, [stats, t]);

  if (isLoading || stats === null) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-muted-foreground">
          <span>{isLoading ? t("loading") : t("stats_unavailable")}</span>
          {formattedUpdatedAt !== null && (
            <span className="shrink-0">
              {t("last_updated_at", { time: formattedUpdatedAt })}
            </span>
          )}
        </div>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <StatCardPlaceholder
              icon={Eye}
              label={t("profile_views")}
              hint={t("stats_syncing")}
            />
            <StatCardPlaceholder
              icon={Zap}
              label={t("total_actions")}
              hint={t("stats_syncing")}
            />
            <StatCardPlaceholder
              icon={Phone}
              label={t("phone_calls")}
              hint={t("stats_syncing")}
            />
            <StatCardPlaceholder
              icon={MapPin}
              label={t("direction_requests")}
              hint={t("stats_syncing")}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-muted-foreground">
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
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <Card
            key={card.id}
            className="relative overflow-hidden min-h-[140px]"
          >
            <div
              className={cn(
                "absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent to-transparent",
                card.gradient,
              )}
            />
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div
                  className={cn(
                    "p-2.5 rounded-lg",
                    card.color === "blue" && "bg-blue-500/10",
                    card.color === "purple" && "bg-purple-500/10",
                    card.color === "orange" && "bg-orange-500/10",
                    card.color === "emerald" && "bg-emerald-500/10",
                  )}
                >
                  <card.icon
                    className={cn(
                      "h-5 w-5",
                      card.color === "blue" && "text-blue-500",
                      card.color === "purple" && "text-purple-500",
                      card.color === "orange" && "text-orange-500",
                      card.color === "emerald" && "text-emerald-500",
                    )}
                  />
                </div>
                <TrendBadge
                  value={card.trend}
                  direction={card.trendDirection}
                />
              </div>
              <AnimatedNumber value={card.value} />
              <div className="text-sm text-muted-foreground">{card.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
