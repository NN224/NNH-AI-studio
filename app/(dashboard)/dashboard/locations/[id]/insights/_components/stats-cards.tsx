"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/stats-cards.tsx
// Stats cards grid showing key metrics: Views, Actions, Calls, Directions

import { useTranslations } from "next-intl";
import {
  Eye,
  Zap,
  Phone,
  MapPin,
  TrendingUp,
  TrendingDown,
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
}

type TrendDirection = "up" | "down" | "stable";

// ============================================================================
// Helper Components
// ============================================================================

function TrendBadge({
  value,
  direction,
}: {
  value: number;
  direction: TrendDirection;
}) {
  const isPositive = direction === "up";
  const isNegative = direction === "down";
  const isNeutral = direction === "stable";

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
    >
      {isPositive && <TrendingUp className="h-3 w-3" />}
      {isNegative && <TrendingDown className="h-3 w-3" />}
      {isPositive && "+"}
      {value.toFixed(0)}%
    </Badge>
  );
}

function StatCardSkeleton() {
  return (
    <Card className="relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent" />
      <CardContent className="pt-6">
        <div className="flex items-start justify-between mb-4">
          <Skeleton className="w-10 h-10 rounded-lg" />
          <Skeleton className="w-16 h-6 rounded-md" />
        </div>
        <Skeleton className="h-9 w-24 mb-1" />
        <Skeleton className="h-4 w-20" />
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function StatsCards({ stats, isLoading }: StatsCardsProps) {
  const t = useTranslations("insights");

  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-4 gap-4">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
    );
  }

  const cards = [
    {
      id: "views",
      icon: Eye,
      value: stats.views.total,
      trend: stats.views.trend,
      trendDirection: stats.views.trendDirection,
      label: t("profile_views"),
      color: "blue",
      gradient: "via-blue-500",
    },
    {
      id: "actions",
      icon: Zap,
      value: stats.actions.total,
      trend: stats.actions.trend,
      trendDirection: stats.actions.trendDirection,
      label: t("total_actions"),
      color: "purple",
      gradient: "via-purple-500",
    },
    {
      id: "calls",
      icon: Phone,
      value: stats.calls.total,
      trend: stats.calls.trend,
      trendDirection: stats.calls.trendDirection,
      label: t("phone_calls"),
      color: "orange",
      gradient: "via-orange-500",
    },
    {
      id: "directions",
      icon: MapPin,
      value: stats.directions.total,
      trend: stats.directions.trend,
      trendDirection: stats.directions.trendDirection,
      label: t("direction_requests"),
      color: "emerald",
      gradient: "via-emerald-500",
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-4">
      {cards.map((card) => (
        <Card key={card.id} className="relative overflow-hidden">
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
              <TrendBadge value={card.trend} direction={card.trendDirection} />
            </div>
            <div className="text-3xl font-bold mb-1">
              {card.value.toLocaleString()}
            </div>
            <div className="text-sm text-muted-foreground">{card.label}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
