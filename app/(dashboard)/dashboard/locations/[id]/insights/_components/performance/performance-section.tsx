"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/performance-section.tsx
// Main Performance section with chart and action breakdown

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  BarChart3,
  Map,
  Phone,
  Globe,
  CalendarDays,
  Lightbulb,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getInsightsPerformance } from "@/app/actions/insights";
import type { InsightsPerformanceResult } from "@/app/actions/insights";
import type { Period } from "../insights-header";
import { PerformanceChart } from "./performance-chart";

// ============================================================================
// Types
// ============================================================================

interface PerformanceSectionProps {
  locationId: string;
  period: Period;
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
}) {
  const colorClasses = {
    cyan: "bg-cyan-500",
    blue: "bg-blue-500",
    purple: "bg-purple-500",
    amber: "bg-amber-500",
  };

  return (
    <div className="flex items-center gap-4">
      <div
        className={cn(
          "p-2 rounded-lg",
          color === "cyan" && "bg-cyan-500/10",
          color === "blue" && "bg-blue-500/10",
          color === "purple" && "bg-purple-500/10",
          color === "amber" && "bg-amber-500/10",
        )}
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
        <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
          <motion.div
            className={cn("h-full rounded-full", colorClasses[color])}
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </div>
      <div className="text-lg font-bold min-w-[50px] text-right">{value}</div>
    </div>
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
}) {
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

function PerformanceSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-6">
      <div className="col-span-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[300px] w-full" />
          </CardContent>
        </Card>
      </div>
      <div className="space-y-6">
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
      </div>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function PerformanceSection({
  locationId,
  period,
}: PerformanceSectionProps) {
  const t = useTranslations("insights");
  const [data, setData] = useState<InsightsPerformanceResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      setError(null);

      const result = await getInsightsPerformance({
        locationId,
        period,
        forceRefresh: false,
      });

      if (result.success && result.data) {
        setData(result.data);
      } else {
        setError(result.error || "Failed to load performance data");
      }

      setIsLoading(false);
    }

    fetchData();
  }, [locationId, period]);

  if (isLoading) {
    return <PerformanceSkeleton />;
  }

  if (error || !data) {
    return (
      <Card className="p-12 text-center">
        <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">
          {t("failed_load_performance")}
        </h3>
        <p className="text-muted-foreground">{error || t("try_again_later")}</p>
      </Card>
    );
  }

  // Calculate action percentages for progress bars
  const totalActions = data.actions.total || 1;
  const actionPercentages = {
    directions: Math.round((data.actions.directions / totalActions) * 100),
    calls: Math.round((data.actions.calls / totalActions) * 100),
    website: Math.round((data.actions.website / totalActions) * 100),
    bookings: Math.round((data.actions.bookings / totalActions) * 100),
  };

  // Calculate maps and search views
  const mapsViews =
    (data.views.maps_desktop || 0) + (data.views.maps_mobile || 0);
  const searchViews =
    (data.views.search_desktop || 0) + (data.views.search_mobile || 0);

  // Generate AI insights based on data
  const insights = [];

  // Insight: Views trend
  if (data.views.total > 1000) {
    insights.push({
      type: "success" as const,
      title: t("insight_high_visibility"),
      description: t("insight_high_visibility_desc", {
        views: data.views.total.toLocaleString(),
      }),
    });
  }

  // Insight: Action conversion
  const conversionRate = (data.actions.total / data.views.total) * 100;
  if (conversionRate > 5) {
    insights.push({
      type: "success" as const,
      title: t("insight_good_conversion"),
      description: t("insight_good_conversion_desc", {
        rate: conversionRate.toFixed(1),
      }),
    });
  } else if (conversionRate < 2) {
    insights.push({
      type: "warning" as const,
      title: t("insight_low_conversion"),
      description: t("insight_low_conversion_desc"),
    });
  }

  // Insight: Channel breakdown
  if (mapsViews > searchViews) {
    insights.push({
      type: "info" as const,
      title: t("insight_maps_dominant"),
      description: t("insight_maps_dominant_desc", {
        percent: Math.round((mapsViews / data.views.total) * 100),
      }),
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="grid grid-cols-3 gap-6">
        {/* Performance Chart */}
        <div className="col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{t("performance_trends")}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t("views_and_actions_over_time")}
                  </p>
                </div>
                {data.cached && (
                  <Badge variant="outline" className="text-xs">
                    {t("cached")}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <PerformanceChart data={data.dailyBreakdown} period={period} />
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Customer Actions Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t("customer_actions")}
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                {t("customer_actions_desc")}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ActionRow
                icon={Map}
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

          {/* AI Insights Card */}
          {insights.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    {t("ai_insights")}
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className="text-xs border-purple-500/30 text-purple-400"
                  >
                    {t("auto_generated")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {insights.slice(0, 3).map((insight, index) => (
                  <AIInsightCard
                    key={index}
                    type={insight.type}
                    title={insight.title}
                    description={insight.description}
                  />
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </motion.div>
  );
}
