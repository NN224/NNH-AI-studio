"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/performance-section.tsx
// Main Performance section with chart and action breakdown

import { useState, useEffect, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  BarChart3,
  Map as MapIcon,
  Phone,
  Globe,
  CalendarDays,
  Lightbulb,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getInsightsPerformance } from "@/app/actions/insights";
import type { InsightsPerformanceResult } from "@/app/actions/insights";
import { getInsightEvents } from "@/app/actions/insight-events";
import type { Period } from "../insights-header";
import { PerformanceChart } from "./performance-chart";
import { PredictionsWidget } from "./predictions-widget";
import { SearchKeywordsCard } from "./search-keywords-card";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";
import { logError } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

interface PerformanceSectionProps {
  locationId: string;
  period: Period;
  onDataLoaded?: (data: CachedPerformanceMetrics) => void;
}

// ============================================================================
// Constants
// ============================================================================

/** High visibility threshold - number of views considered "high" */
const HIGH_VISIBILITY_THRESHOLD = 1000;

/** Conversion rate thresholds */
const GOOD_CONVERSION_THRESHOLD = 5; // %
const LOW_CONVERSION_THRESHOLD = 2; // %

/** Period to days mapping for consistent data fetching */
const PERIOD_TO_DAYS: Record<Period, number> = {
  "1d": 1,
  "7d": 7,
  "14d": 14,
  "30d": 30,
  "90d": 90,
  thisMonth: 31, // Approximate, events will be filtered by actual dates
  lastMonth: 31,
  thisYear: 365,
};

// ============================================================================
// Helper Functions
// ============================================================================

/** Convert period to number of days */
function periodToDays(period: Period): number {
  return PERIOD_TO_DAYS[period] ?? 30;
}

/** Safely calculate percentage avoiding division by zero */
function calculatePercentage(value: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((value / total) * 100);
}

/** Safely calculate conversion rate (actions/views) avoiding division by zero */
function calculateConversionRate(actions: number, views: number): number {
  if (views === 0 || !Number.isFinite(views)) return 0;
  const rate = (actions / views) * 100;
  return Number.isFinite(rate) ? rate : 0;
}

function formatImpact(score: number | null | undefined): {
  label: string;
  className: string;
} {
  if (score === null || score === undefined) {
    return { label: "0", className: "text-zinc-400" };
  }
  if (score > 0) return { label: `+${score}`, className: "text-emerald-500" };
  if (score < 0) return { label: `${score}`, className: "text-red-500" };
  return { label: "0", className: "text-zinc-400" };
}

// ============================================================================
// Action Row Component
// ============================================================================

function ActionRow({
  icon: Icon,
  label,
  value,
  percentage,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  percentage: number;
  color: "cyan" | "blue" | "purple" | "amber";
}): React.JSX.Element {
  const colorClasses = {
    cyan: "bg-cyan-500",
    blue: "bg-blue-500",
    purple: "bg-purple-500",
    amber: "bg-amber-500",
  };

  return (
    <fieldset
      className="flex items-center gap-4"
      aria-label={`${label}: ${value}`}
    >
      <div
        className={cn(
          "p-2 rounded-lg",
          color === "cyan" && "bg-cyan-500/10",
          color === "blue" && "bg-blue-500/10",
          color === "purple" && "bg-purple-500/10",
          color === "amber" && "bg-amber-500/10",
        )}
        aria-hidden="true"
      >
        <Icon
          className={cn(
            "h-4 w-4",
            color === "cyan" && "text-cyan-500",
            color === "blue" && "text-blue-500",
            color === "purple" && "text-purple-500",
            color === "amber" && "text-amber-500",
          )}
        />
      </div>
      <div className="flex-1">
        <div className="text-sm font-medium mb-2">{label}</div>
        <div
          className="h-2 bg-zinc-800 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${percentage}% of total actions`}
        >
          <motion.div
            className={cn("h-full rounded-full", colorClasses[color])}
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </div>
      <div className="text-lg font-bold min-w-[50px] text-right">{value}</div>
    </fieldset>
  );
}

// ============================================================================
// AI Insight Card Component
// ============================================================================

function AIInsightCard({
  type,
  title,
  description,
}: {
  type: "success" | "warning" | "info";
  title: string;
  description: string;
}): React.JSX.Element {
  const colors = {
    success: {
      bg: "from-emerald-500/5 to-emerald-500/10",
      border: "border-emerald-500/20",
      icon: "bg-emerald-500/20 text-emerald-500",
    },
    warning: {
      bg: "from-amber-500/5 to-amber-500/10",
      border: "border-amber-500/20",
      icon: "bg-amber-500/20 text-amber-500",
    },
    info: {
      bg: "from-blue-500/5 to-blue-500/10",
      border: "border-blue-500/20",
      icon: "bg-blue-500/20 text-blue-400",
    },
  };

  return (
    <div
      className={cn(
        "p-4 rounded-lg border bg-gradient-to-r",
        colors[type].bg,
        colors[type].border,
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn("p-1.5 rounded-lg shrink-0", colors[type].icon)}>
          <Lightbulb className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold mb-1">{title}</h3>
          <p className="text-xs text-zinc-400">{description}</p>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Loading Skeleton
// ============================================================================

function PerformanceSkeleton(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-36" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[200px] w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function PerformanceSection({
  locationId,
  period,
  onDataLoaded,
}: PerformanceSectionProps): React.JSX.Element {
  const t = useTranslations("insights");
  const [data, setData] = useState<InsightsPerformanceResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<
    {
      id: string;
      title: string;
      eventDate: string | Date;
      impactScore: number | null;
      description: string | null;
    }[]
  >([]);
  const [eventsLoading, setEventsLoading] = useState(false);

  const hasError = error !== null && error !== undefined && error !== "";
  const hasData = data !== null && data !== undefined;

  // Store callback in ref to prevent infinite loops if parent passes inline function
  // This ensures effect doesn't re-run when callback reference changes
  const onDataLoadedRef = useRef(onDataLoaded);
  onDataLoadedRef.current = onDataLoaded;

  useEffect((): (() => void) => {
    let mounted = true;
    let controller: AbortController | null = null;
    let eventsController: AbortController | null = null;

    async function fetchData(): Promise<void> {
      // Create AbortController for this fetch
      controller = new AbortController();
      setIsLoading(true);
      setError(null);

      try {
        const result = await getInsightsPerformance({
          locationId,
          period,
          forceRefresh: false,
        });

        // Check if component is still mounted AND request wasn't aborted
        if (!mounted || controller.signal.aborted) return;

        if (
          result.success &&
          result.data !== null &&
          result.data !== undefined
        ) {
          setData(result.data);
          // Use ref to call callback (avoids stale closure and infinite loop issues)
          onDataLoadedRef.current?.({
            views: result.data.views,
            actions: result.data.actions,
            dailyBreakdown: result.data.dailyBreakdown,
          });
        } else {
          setError(result.error ?? "Failed to load performance data");
        }
      } catch (err) {
        // Don't update state if unmounted or aborted
        if (!mounted || controller?.signal.aborted) return;

        // Log full error for debugging, but only show generic message to user
        logError("[PerformanceSection] Error:", err);
        setError(err instanceof Error ? err.message : "Unknown error occurred");
      } finally {
        // Only update loading state if still valid and not aborted
        if (mounted && !controller?.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    async function fetchEvents(): Promise<void> {
      eventsController = new AbortController();
      setEventsLoading(true);
      try {
        const result = await getInsightEvents({
          locationId,
          days: periodToDays(period),
        });
        if (!mounted || eventsController.signal.aborted) return;
        const eventsPayload = result.data?.events;
        if (result.success && Array.isArray(eventsPayload)) {
          setEvents(eventsPayload);
        }
      } catch (err) {
        if (!mounted || eventsController?.signal.aborted) return;
        logError("[PerformanceSection] events error:", err);
      } finally {
        if (mounted && !eventsController?.signal.aborted) {
          setEventsLoading(false);
        }
      }
    }

    void fetchData();
    void fetchEvents();

    return () => {
      mounted = false;
      controller?.abort(); // Cancel any pending request
      eventsController?.abort();
    };
  }, [locationId, period]);

  // Memoize insights - MUST be before any conditional returns (Rules of Hooks)
  const insights = useMemo((): Array<{
    id: string;
    type: "success" | "warning" | "info";
    title: string;
    description: string;
  }> => {
    // Return empty array if no data yet
    if (data === null) return [];

    const result: Array<{
      id: string;
      type: "success" | "warning" | "info";
      title: string;
      description: string;
    }> = [];

    // Calculate maps and search views
    const mapsViews =
      (data.views.maps_desktop ?? 0) + (data.views.maps_mobile ?? 0);
    const searchViews =
      (data.views.search_desktop ?? 0) + (data.views.search_mobile ?? 0);

    // Insight: Views trend
    if (data.views.total > HIGH_VISIBILITY_THRESHOLD) {
      result.push({
        id: "high-visibility",
        type: "success",
        title: t("insight_high_visibility"),
        description: t("insight_high_visibility_desc", {
          views: data.views.total.toLocaleString(),
        }),
      });
    }

    // Insight: Action conversion (safe from division by zero)
    const conversionRate = calculateConversionRate(
      data.actions.total,
      data.views.total,
    );

    if (conversionRate > GOOD_CONVERSION_THRESHOLD) {
      result.push({
        id: "good-conversion",
        type: "success",
        title: t("insight_good_conversion"),
        description: t("insight_good_conversion_desc", {
          rate: conversionRate.toFixed(1),
        }),
      });
    } else if (conversionRate < LOW_CONVERSION_THRESHOLD) {
      result.push({
        id: "low-conversion",
        type: "warning",
        title: t("insight_low_conversion"),
        description: t("insight_low_conversion_desc"),
      });
    }

    // Insight: Channel breakdown
    if (mapsViews > searchViews && data.views.total > 0) {
      result.push({
        id: "maps-dominant",
        type: "info",
        title: t("insight_maps_dominant"),
        description: t("insight_maps_dominant_desc", {
          percent: calculatePercentage(mapsViews, data.views.total),
        }),
      });
    }

    return result;
  }, [data, t]);

  // Calculate action percentages - also memoized to prevent recalculation
  const actionPercentages = useMemo((): {
    directions: number;
    calls: number;
    website: number;
    bookings: number;
  } => {
    if (data === null) {
      return { directions: 0, calls: 0, website: 0, bookings: 0 };
    }
    return {
      directions: calculatePercentage(
        data.actions.directions,
        data.actions.total,
      ),
      calls: calculatePercentage(data.actions.calls, data.actions.total),
      website: calculatePercentage(data.actions.website, data.actions.total),
      bookings: calculatePercentage(data.actions.bookings, data.actions.total),
    };
  }, [data]);

  // Early returns AFTER all hooks
  if (isLoading) {
    return <PerformanceSkeleton />;
  }

  if (hasError || !hasData) {
    // CRITICAL: Don't expose raw error object to user
    // Send detailed error to logging/monitoring in fetchData; render generic message only
    return (
      <Card className="p-12 text-center">
        <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">
          {t("failed_load_performance")}
        </h3>
        <p className="text-muted-foreground">{t("try_again_later")}</p>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="space-y-6">
        {/* Customer Actions + AI Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-4 w-4 text-cyan-400" />
                {t("customer_actions")}
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                {t("customer_actions_desc")}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ActionRow
                icon={MapIcon}
                label={t("direction_requests")}
                value={data.actions.directions}
                percentage={actionPercentages.directions}
                color="cyan"
              />
              <ActionRow
                icon={Phone}
                label={t("phone_calls")}
                value={data.actions.calls}
                percentage={actionPercentages.calls}
                color="blue"
              />
              <ActionRow
                icon={Globe}
                label={t("website_visits")}
                value={data.actions.website}
                percentage={actionPercentages.website}
                color="purple"
              />
              <ActionRow
                icon={CalendarDays}
                label={t("bookings")}
                value={data.actions.bookings}
                percentage={actionPercentages.bookings}
                color="amber"
              />
            </CardContent>
          </Card>

          <Card className="border-purple-500/20 bg-gradient-to-br from-purple-500/5 via-transparent to-transparent">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-400" />
                  {t("ai_insights")}
                </CardTitle>
                <Badge
                  variant="outline"
                  className="text-xs border-purple-500/30 text-purple-400"
                >
                  {t("auto_generated")}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {t("ai_insights_desc")}
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {insights.length > 0 ? (
                insights
                  .slice(0, 3)
                  .map((insight) => (
                    <AIInsightCard
                      key={insight.id}
                      type={insight.type}
                      title={insight.title}
                      description={insight.description}
                    />
                  ))
              ) : (
                <div className="space-y-3">
                  <AIInsightCard
                    type="info"
                    title={t("insights_positive_start")}
                    description={t("insights_positive_start_desc")}
                  />
                  <AIInsightCard
                    type="success"
                    title={t("insights_keep_going")}
                    description={t("insights_keep_going_desc")}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Performance Trends */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-blue-400" />
                  {t("performance_trends")}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {t("views_and_actions_over_time")}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  {t("updated_on", {
                    date: new Date(data.periodEnd).toLocaleDateString(),
                  })}
                </p>
              </div>
              {data.cached === true && (
                <Badge variant="outline" className="text-xs">
                  {t("cached")}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="min-w-0">
            <PerformanceChart data={data.dailyBreakdown} period={period} />
          </CardContent>
        </Card>

        {/* Actionable Insights */}
        <Card className="border-emerald-500/20 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-emerald-400" />
              {t("actionable_insights")}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {t("actionable_insights_desc")}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {eventsLoading ? (
              <Skeleton className="h-12 w-full" />
            ) : events.length === 0 ? (
              <div className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-3">
                  <TrendingUp className="h-4 w-4 text-emerald-400 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-white/90">
                      {t("actionable_tip_title_1")}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("actionable_tip_desc_1")}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Sparkles className="h-4 w-4 text-purple-400 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-white/90">
                      {t("actionable_tip_title_2")}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("actionable_tip_desc_2")}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapIcon className="h-4 w-4 text-cyan-400 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-white/90">
                      {t("actionable_tip_title_3")}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("actionable_tip_desc_3")}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              events.slice(0, 5).map((event) => {
                const { label, className } = formatImpact(event.impactScore);
                const date =
                  event.eventDate instanceof Date
                    ? event.eventDate
                    : new Date(event.eventDate);
                const hasDescription =
                  event.description !== null &&
                  event.description !== undefined &&
                  event.description.trim() !== "";
                return (
                  <div
                    key={event.id}
                    className="flex items-start justify-between gap-3"
                  >
                    <div className="flex-1">
                      <div className="text-sm font-medium">{event.title}</div>
                      {hasDescription && (
                        <div className="text-xs text-muted-foreground line-clamp-2">
                          {event.description}
                        </div>
                      )}
                      <div className="text-[11px] text-muted-foreground mt-1">
                        {date.toLocaleDateString()}
                      </div>
                    </div>
                    <span className={cn("text-sm font-semibold", className)}>
                      {label}
                    </span>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* AI Forecast */}
        <PredictionsWidget locationId={locationId} />

        {/* What customers searched to find this business (from Google) */}
        <SearchKeywordsCard
          locationId={locationId}
          className="h-full flex flex-col"
        />
      </div>
    </motion.div>
  );
}
