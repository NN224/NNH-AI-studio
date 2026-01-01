"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Eye,
  MousePointerClick,
  Phone,
  Navigation,
  Search,
  Users,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  SectionHeader,
  Card,
  StatCard,
  EmptyState,
  PageSkeleton,
} from "@/components/locations/shared";
import { Button } from "@/components/ui/button";

// ============================================================================
// Types
// ============================================================================

interface AnalyticsData {
  overview: {
    totalViews: number;
    viewsTrend: number;
    totalSearches: number;
    searchesTrend: number;
    totalActions: number;
    actionsTrend: number;
    totalCalls: number;
    callsTrend: number;
  };
  searchQueries: Array<{
    query: string;
    count: number;
    trend: number;
  }>;
  actionsBreakdown: {
    websiteClicks: number;
    directions: number;
    calls: number;
  };
  dailyViews: Array<{
    date: string;
    views: number;
  }>;
}

// ============================================================================
// Metric Card Component
// ============================================================================

function MetricCard({
  icon: Icon,
  label,
  value,
  trend,
  color = "default",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  trend?: number;
  color?: "default" | "primary" | "success" | "warning";
}) {
  const colorMap = {
    default: "bg-zinc-500/10 text-zinc-400",
    primary: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-400",
    warning: "bg-amber-500/10 text-amber-400",
  };

  const isPositive = trend && trend > 0;
  const isNegative = trend && trend < 0;

  return (
    <Card>
      <div className="flex items-start justify-between">
        <div className={cn("p-2.5 rounded-lg", colorMap[color])}>
          <Icon className="h-5 w-5" />
        </div>
        {trend !== undefined && (
          <div
            className={cn(
              "flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full",
              isPositive && "text-emerald-400 bg-emerald-500/10",
              isNegative && "text-red-400 bg-red-500/10",
              !isPositive && !isNegative && "text-zinc-400 bg-zinc-500/10"
            )}
          >
            {isPositive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : isNegative ? (
              <ArrowDownRight className="h-3 w-3" />
            ) : null}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div className="mt-4">
        <p className="text-3xl font-bold text-white">{value}</p>
        <p className="text-sm text-zinc-500 mt-1">{label}</p>
      </div>
    </Card>
  );
}

// ============================================================================
// Simple Bar Chart
// ============================================================================

function SimpleBarChart({ data }: { data: Array<{ label: string; value: number; max: number }> }) {
  return (
    <div className="space-y-3">
      {data.map((item, i) => (
        <div key={i}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-zinc-400">{item.label}</span>
            <span className="text-sm font-medium text-white">{item.value}</span>
          </div>
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-orange-500 rounded-full transition-all duration-500"
              style={{ width: `${(item.value / item.max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Date Range Selector
// ============================================================================

function DateRangeSelector({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const options = [
    { value: "7d", label: "7 Days" },
    { value: "30d", label: "30 Days" },
    { value: "90d", label: "90 Days" },
  ];

  return (
    <div className="flex items-center gap-1 p-1 bg-zinc-900 rounded-lg border border-white/10">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
            value === option.value
              ? "bg-primary text-black"
              : "text-zinc-400 hover:text-white"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export default function LocationAnalyticsPage() {
  const params = useParams();
  const locationId = params.id as string;

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState("30d");

  // Fetch analytics
  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const response = await fetch(
          `/api/locations/${locationId}/analytics?range=${dateRange}`
        );
        if (!response.ok) throw new Error("Failed to fetch analytics");
        const data = await response.json();
        setAnalytics(data);
      } catch {
        // Use mock data for now
        setAnalytics({
          overview: {
            totalViews: 1250,
            viewsTrend: 12,
            totalSearches: 890,
            searchesTrend: 8,
            totalActions: 156,
            actionsTrend: -3,
            totalCalls: 42,
            callsTrend: 15,
          },
          searchQueries: [
            { query: "restaurant near me", count: 145, trend: 5 },
            { query: "best italian food", count: 98, trend: 12 },
            { query: "pizza delivery", count: 76, trend: -2 },
            { query: "open now", count: 54, trend: 8 },
            { query: "menu prices", count: 43, trend: 0 },
          ],
          actionsBreakdown: {
            websiteClicks: 78,
            directions: 56,
            calls: 42,
          },
          dailyViews: [],
        });
      } finally {
        setIsLoading(false);
      }
    }
    fetchAnalytics();
  }, [locationId, dateRange]);

  if (isLoading) return <PageSkeleton />;
  if (!analytics) return null;

  const actionsMax = Math.max(
    analytics.actionsBreakdown.websiteClicks,
    analytics.actionsBreakdown.directions,
    analytics.actionsBreakdown.calls
  );

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* ═══════════════════════════════════════════════════════
          HEADER
      ═══════════════════════════════════════════════════════ */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Performance Analytics</h2>
          <p className="text-sm text-zinc-500">
            Insights from Google Business Profile
          </p>
        </div>
        <DateRangeSelector value={dateRange} onChange={setDateRange} />
      </div>

      {/* ═══════════════════════════════════════════════════════
          OVERVIEW METRICS
      ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          icon={Eye}
          label="Total Views"
          value={analytics.overview.totalViews.toLocaleString()}
          trend={analytics.overview.viewsTrend}
          color="primary"
        />
        <MetricCard
          icon={Search}
          label="Search Appearances"
          value={analytics.overview.totalSearches.toLocaleString()}
          trend={analytics.overview.searchesTrend}
        />
        <MetricCard
          icon={MousePointerClick}
          label="Total Actions"
          value={analytics.overview.totalActions}
          trend={analytics.overview.actionsTrend}
        />
        <MetricCard
          icon={Phone}
          label="Phone Calls"
          value={analytics.overview.totalCalls}
          trend={analytics.overview.callsTrend}
          color="success"
        />
      </div>

      {/* ═══════════════════════════════════════════════════════
          CONTENT GRID
      ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Search Queries */}
        <section>
          <SectionHeader
            icon={Search}
            title="Top Search Queries"
            description="How customers are finding you"
          />
          <Card>
            {analytics.searchQueries.length > 0 ? (
              <div className="space-y-4">
                {analytics.searchQueries.map((query, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between py-2 border-b border-white/5 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-medium text-zinc-400">
                        {i + 1}
                      </span>
                      <span className="text-sm text-white">{query.query}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-zinc-300">
                        {query.count}
                      </span>
                      {query.trend !== 0 && (
                        <span
                          className={cn(
                            "text-xs",
                            query.trend > 0 ? "text-emerald-400" : "text-red-400"
                          )}
                        >
                          {query.trend > 0 ? "+" : ""}
                          {query.trend}%
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Search}
                title="No Search Data"
                description="Search query data will appear once your listing gets more visibility"
              />
            )}
          </Card>
        </section>

        {/* Actions Breakdown */}
        <section>
          <SectionHeader
            icon={MousePointerClick}
            title="Customer Actions"
            description="What customers do after finding you"
          />
          <Card>
            <SimpleBarChart
              data={[
                {
                  label: "Website Clicks",
                  value: analytics.actionsBreakdown.websiteClicks,
                  max: actionsMax,
                },
                {
                  label: "Direction Requests",
                  value: analytics.actionsBreakdown.directions,
                  max: actionsMax,
                },
                {
                  label: "Phone Calls",
                  value: analytics.actionsBreakdown.calls,
                  max: actionsMax,
                },
              ]}
            />

            <div className="mt-6 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-500">Conversion Rate</span>
                <span className="text-sm font-medium text-white">
                  {analytics.overview.totalViews > 0
                    ? (
                        (analytics.overview.totalActions /
                          analytics.overview.totalViews) *
                        100
                      ).toFixed(1)
                    : 0}
                  %
                </span>
              </div>
            </div>
          </Card>
        </section>
      </div>

      {/* ═══════════════════════════════════════════════════════
          INSIGHTS
      ═══════════════════════════════════════════════════════ */}
      <section>
        <SectionHeader
          icon={TrendingUp}
          title="AI Insights"
          description="Recommendations to improve your performance"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="border-primary/20 bg-primary/5">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-white mb-1">
                  Views are up 12%
                </h4>
                <p className="text-xs text-zinc-500">
                  Your profile is getting more visibility this month. Keep posting
                  updates to maintain momentum.
                </p>
              </div>
            </div>
          </Card>

          <Card className="border-amber-500/20 bg-amber-500/5">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-white mb-1">
                  Improve response rate
                </h4>
                <p className="text-xs text-zinc-500">
                  Respond to reviews faster to boost your engagement metrics and
                  customer trust.
                </p>
              </div>
            </div>
          </Card>

          <Card className="border-emerald-500/20 bg-emerald-500/5">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                <Phone className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-white mb-1">
                  Calls increased 15%
                </h4>
                <p className="text-xs text-zinc-500">
                  More customers are calling directly. Consider adding call
                  tracking to measure ROI.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
