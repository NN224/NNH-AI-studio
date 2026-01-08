"use client";

import {
  Star,
  MessageSquare,
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslations } from "next-intl";
// TODO: Replace with new Server Actions-based chart components
// import {
//   ReviewsTrendChart,
//   RatingDistributionChart,
// } from "@/components/dashboard/charts";
import { cn } from "@/lib/utils";

interface ReviewStats {
  totalReviews: number;
  previousMonthReviews: number;
  averageRating: number;
  previousMonthAverageRating: number;
  repliedCount: number;
  unrepliedCount: number;
}

interface RatingDistribution {
  rating: number;
  count: number;
}

interface DailyReviewCount {
  date: string;
  count: number;
}

interface DashboardClientProps {
  stats: ReviewStats;
  ratingDistribution: RatingDistribution[];
  dailyReviews: DailyReviewCount[];
}

function calculatePercentageChange(current: number, previous: number): number {
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return ((current - previous) / previous) * 100;
}

interface TrendIndicatorProps {
  change: number;
  suffix?: string;
}

function TrendIndicator({ change, suffix }: TrendIndicatorProps) {
  const t = useTranslations("dashboard");
  const isPositive = change > 0;
  const isNeutral = change === 0;
  const absChange = Math.abs(change).toFixed(1);
  const suffixText = suffix || t("from_last_month");

  if (isNeutral) {
    return (
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="h-3 w-3" />
        <span>
          {t("no_change")} {suffixText}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-1 text-xs",
        isPositive
          ? "text-green-600 dark:text-green-400"
          : "text-red-600 dark:text-red-400",
      )}
    >
      {isPositive ? (
        <TrendingUp className="h-3 w-3" />
      ) : (
        <TrendingDown className="h-3 w-3" />
      )}
      <span>
        {isPositive ? "+" : "-"}
        {absChange}% {suffixText}
      </span>
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: number;
  trendSuffix?: string;
  description?: string;
}

function StatCard({
  title,
  value,
  icon,
  trend,
  trendSuffix,
  description,
}: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {trend !== undefined && (
          <TrendIndicator change={trend} suffix={trendSuffix} />
        )}
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function DashboardClient({
  stats,
  ratingDistribution,
  dailyReviews: _dailyReviews,
}: DashboardClientProps) {
  const t = useTranslations("dashboard");

  // Calculate trends
  const reviewsTrend = calculatePercentageChange(
    stats.totalReviews,
    stats.previousMonthReviews,
  );

  const ratingTrend = calculatePercentageChange(
    stats.averageRating,
    stats.previousMonthAverageRating,
  );

  // Calculate response rate
  const responseRate =
    stats.totalReviews > 0
      ? ((stats.repliedCount / stats.totalReviews) * 100).toFixed(1)
      : "0";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {t("dashboard_title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("dashboard_overview")}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("total_reviews")}
          value={stats.totalReviews.toLocaleString()}
          icon={<MessageSquare className="h-4 w-4" />}
          trend={reviewsTrend}
        />
        <StatCard
          title={t("average_rating")}
          value={stats.averageRating.toFixed(1)}
          icon={<Star className="h-4 w-4" />}
          trend={ratingTrend}
        />
        <StatCard
          title={t("response_rate")}
          value={`${responseRate}%`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          description={t("replied_count", {
            replied: stats.repliedCount,
            total: stats.totalReviews,
          })}
        />
        <StatCard
          title={t("pending_replies")}
          value={stats.unrepliedCount}
          icon={<Clock className="h-4 w-4" />}
          description={t("reviews_awaiting_your_response")}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Reviews Trend Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              {t("reviews_over_time")}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {t("daily_review_count")}
            </p>
          </CardHeader>
          <CardContent>
            {/* TODO: Replace with new Server Actions-based chart component */}
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              {t("chart_placeholder")}
            </div>
            {/* <ReviewsTrendChart data={dailyReviews} /> */}
          </CardContent>
        </Card>

        {/* Rating Distribution Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              {t("rating_distribution")}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {t("rating_breakdown")}
            </p>
          </CardHeader>
          <CardContent>
            {/* TODO: Replace with new Server Actions-based chart component */}
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              {t("chart_placeholder")}
            </div>
            {/* <RatingDistributionChart data={ratingDistribution} /> */}
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            {t("quick_summary")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-muted/50 p-4 text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {ratingDistribution.find((r) => r.rating === 5)?.count ?? 0}
              </div>
              <p className="text-sm text-muted-foreground">
                {t("5star_reviews")}
              </p>
            </div>
            <div className="rounded-lg bg-muted/50 p-4 text-center">
              <div className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">
                {ratingDistribution
                  .filter((r) => r.rating >= 3 && r.rating <= 4)
                  .reduce((sum, r) => sum + r.count, 0)}
              </div>
              <p className="text-sm text-muted-foreground">
                {t("34_star_reviews")}
              </p>
            </div>
            <div className="rounded-lg bg-muted/50 p-4 text-center">
              <div className="text-3xl font-bold text-red-600 dark:text-red-400">
                {ratingDistribution
                  .filter((r) => r.rating <= 2)
                  .reduce((sum, r) => sum + r.count, 0)}
              </div>
              <p className="text-sm text-muted-foreground">
                {t("12_star_reviews")}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
