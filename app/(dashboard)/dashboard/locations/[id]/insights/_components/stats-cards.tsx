"use client";

import { useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Eye, Phone, MapPin, Globe, CalendarDays } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import type {
  QuickStats,
  InsightsPerformanceResult,
} from "@/app/actions/insights";
import type {
  ExplainedMetrics,
  MetricKey,
} from "@/lib/overview/explain-metrics";
import { getBcp47Locale } from "@/lib/i18n/locale";
import { DropReason } from "./stats-cards/drop-reason";
import { AnimatedNumber } from "./stats-cards/animated-number";
import { TrendBadge } from "./stats-cards/trend-badge";
import { StatCardSkeleton } from "./stats-cards/stat-card-skeleton";
import { StatCardPlaceholder } from "./stats-cards/stat-card-placeholder";

// ============================================================================
// Types
// ============================================================================

interface MetricItem {
  total: number;
  trend?: number | null;
  trendDirection?: "up" | "down" | "stable";
}

type ExtendedQuickStats = QuickStats & {
  website?: MetricItem;
  bookings?: MetricItem;
};

interface StatsCardsProps {
  stats: ExtendedQuickStats | null;
  performanceData?: InsightsPerformanceResult | null;
  explained?: ExplainedMetrics;
  isLoading?: boolean;
  lastUpdatedAt?: Date | null;
  isRefreshing?: boolean;
}

/** Same thresholds as the quick stats action (+/-5%). */
function directionOf(trend: number | null): "up" | "down" | "stable" {
  if (trend === null) return "stable";
  return trend > 5 ? "up" : trend < -5 ? "down" : "stable";
}

// ============================================================================
// Main Component
// ============================================================================

export function StatsCards({
  stats,
  performanceData,
  explained,
  isLoading = false,
  lastUpdatedAt,
  isRefreshing = false,
}: StatsCardsProps): React.JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale();
  const formattedUpdatedAt = lastUpdatedAt
    ? lastUpdatedAt.toLocaleTimeString(getBcp47Locale(locale), {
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

    // Website clicks and bookings are not in the quick stats: their change comes from
    // the period comparison (null only when the previous period had none).
    const websiteTotal =
      stats?.website?.total ?? performanceData?.actions.website ?? 0;
    const websiteTrend =
      stats?.website?.trend ??
      performanceData?.changes?.actions.website ??
      null;
    const websiteDirection =
      stats?.website?.trendDirection ?? directionOf(websiteTrend);

    // Bookings (only when non-zero)
    const bookingsTotal =
      stats?.bookings?.total ?? performanceData?.actions.bookings ?? 0;
    const bookingsTrend =
      stats?.bookings?.trend ??
      performanceData?.changes?.actions.bookings ??
      null;
    const bookingsDirection =
      stats?.bookings?.trendDirection ?? directionOf(bookingsTrend);

    const baseCards = [
      {
        id: "views",
        tone: "info" as IconChipTone,
        icon: Eye,
        value: viewsTotal,
        trend: viewsTrend,
        trendDirection: viewsDirection,
        label: t("profile_views"),
        explanation: t("explanation_views"),
      },
      {
        id: "calls",
        tone: "success" as IconChipTone,
        icon: Phone,
        value: callsTotal,
        trend: callsTrend,
        trendDirection: callsDirection,
        label: t("phone_calls"),
        explanation: t("explanation_calls"),
      },
      {
        id: "directions",
        tone: "brand" as IconChipTone,
        icon: MapPin,
        value: directionsTotal,
        trend: directionsTrend,
        trendDirection: directionsDirection,
        label: t("direction_requests"),
        explanation: t("explanation_directions"),
      },
      {
        id: "website",
        tone: "warning" as IconChipTone,
        icon: Globe,
        value: websiteTotal,
        trend: websiteTrend,
        trendDirection: websiteDirection,
        label: t("website_clicks"),
        explanation: t("explanation_website_clicks"),
      },
    ];

    if (bookingsTotal > 0) {
      baseCards.push({
        id: "bookings",
        tone: "danger" as IconChipTone,
        icon: CalendarDays,
        value: bookingsTotal,
        trend: bookingsTrend,
        trendDirection: bookingsDirection,
        label: t("bookings"),
        explanation: t("explanation_bookings"),
      });
    }

    return baseCards;
  }, [stats, performanceData, t]);

  if (isLoading || (stats === null && !performanceData)) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-caption sm:text-xs text-muted-foreground print:hidden">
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
              tone="info"
              label={t("profile_views")}
              explanation={t("explanation_views")}
              hint={t("stats_syncing")}
            />
            <StatCardPlaceholder
              icon={Phone}
              tone="success"
              label={t("phone_calls")}
              explanation={t("explanation_calls")}
              hint={t("stats_syncing")}
            />
            <StatCardPlaceholder
              icon={MapPin}
              tone="brand"
              label={t("direction_requests")}
              explanation={t("explanation_directions")}
              hint={t("stats_syncing")}
            />
            <StatCardPlaceholder
              icon={Globe}
              tone="warning"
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
      <div className="flex flex-wrap items-center justify-between gap-2 text-caption sm:text-xs text-muted-foreground print:hidden">
        <div className="flex items-center gap-2">
          <span>{t("stats_snapshot")}</span>
          {isRefreshing && (
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-warning-bg animate-pulse" />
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
          <Card key={card.id} className="min-h-[130px] sm:min-h-[140px]">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start justify-between mb-3">
                <IconChip icon={card.icon} tone={card.tone} />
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
              <DropReason metric={explained?.[card.id as MetricKey]} />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
