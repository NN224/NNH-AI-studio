"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import {
  BarChart3,
  TrendingUp,
  MessageSquare,
  Star,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BusinessStatsCardProps {
  summary: {
    totalReviews: number;
    averageRating: number;
    newReviewsToday: number;
    newReviewsThisWeek: number;
    pendingReplies: number;
    recentPositive: number;
    recentNegative: number;
  };
  insights: string[];
  greeting: string;
}

/**
 * BusinessStatsCard Component
 *
 * Displays business performance statistics with key metrics and insights.
 * Renders a grid of stats (reviews, ratings, pending replies) and a list of observations.
 *
 * @param props - BusinessStatsCardProps
 * @param props.summary - Business statistics summary containing totalReviews, averageRating,
 *                         newReviewsToday, newReviewsThisWeek, pendingReplies, recentPositive, recentNegative
 * @param props.insights - Array of insight strings to display as bullet points
 * @param props.greeting - Greeting message to display above stats
 * @returns React.ReactElement - Rendered business stats card with animation
 *
 * @example
 * ```tsx
 * <BusinessStatsCard
 *   summary={{
 *     totalReviews: 150,
 *     averageRating: 4.5,
 *     pendingReplies: 3,
 *     // ... other stats
 *   }}
 *   insights={["Strong customer satisfaction", "Quick response rate"]}
 *   greeting="Here's your business snapshot"
 * />
 * ```
 */
export function BusinessStatsCard({
  summary,
  insights,
  greeting,
}: BusinessStatsCardProps): React.ReactElement {
  const t = useTranslations("agent");
  const localizedGreeting =
    summary.newReviewsToday > 0
      ? t("activity_summary_new_reviews_today", {
          count: summary.newReviewsToday,
        })
      : t("activity_summary_overview_greeting");
  const localizedInsights = [
    summary.newReviewsToday > 0
      ? t("activity_summary_new_reviews_insight", {
          count: summary.newReviewsToday,
        })
      : null,
    summary.recentNegative > 0
      ? t("activity_summary_negative_reviews_week", {
          count: summary.recentNegative,
        })
      : null,
    summary.pendingReplies > 0
      ? t("activity_summary_pending_replies_insight", {
          count: summary.pendingReplies,
        })
      : null,
    summary.recentPositive > 3
      ? t("activity_summary_positive_reviews_week", {
          count: summary.recentPositive,
        })
      : null,
    summary.averageRating >= 4.5
      ? t("activity_summary_excellent_rating", {
          rating: summary.averageRating.toFixed(1),
        })
      : null,
  ].filter((insight): insight is string => insight !== null);
  const displayedInsights =
    localizedInsights.length > 0 ? localizedInsights : insights;

  const stats = [
    {
      id: "total-reviews",
      label: t("total_reviews"),
      value: summary.totalReviews,
      icon: MessageSquare,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      id: "average-rating",
      label: t("average_rating"),
      value: `${summary.averageRating} ★`,
      icon: Star,
      color: "text-foreground",
      bg: "bg-accent/10",
    },
    {
      id: "pending-replies",
      label: t("pending_replies"),
      value: summary.pendingReplies,
      icon: AlertCircle,
      color: summary.pendingReplies > 0 ? "text-destructive" : "text-success",
      bg: summary.pendingReplies > 0 ? "bg-destructive/10" : "bg-success/10",
    },
    {
      id: "weekly-positive",
      label: t("weekly_positive"),
      value: summary.recentPositive,
      icon: TrendingUp,
      color: "text-success",
      bg: "bg-success/10",
    },
  ];

  const MotionCard = motion(Card);

  return (
    <MotionCard
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="border-brand/30 bg-zinc-950/40 backdrop-blur-xl shadow-xl"
    >
      {/* Header */}
      <CardHeader className="border-b border-white/5 pb-3">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-brand/20 flex items-center justify-center">
            <BarChart3 className="size-4 text-brand" />
          </div>
          <h4 className="text-sm font-semibold text-white">
            {t("business_performance_overview")}
          </h4>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {/* Greeting */}
        <p className="text-sm text-zinc-300 font-medium">
          {localizedGreeting || greeting}
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat, i) => (
            <div
              key={stat.id}
              data-testid={`business-stat-${i}`}
              className="p-3 rounded-lg bg-zinc-900/50 border border-white/5 space-y-1"
            >
              <div className="flex items-center gap-2">
                <stat.icon
                  className={cn("size-3.5", stat.color)}
                  data-testid={`business-stat-icon-${i}`}
                />
                <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">
                  {stat.label}
                </span>
              </div>
              <p
                className="text-lg font-bold text-white"
                data-testid={`business-stat-value-${i}`}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Quick Insights List */}
        {displayedInsights.length > 0 && (
          <div className="space-y-2">
            <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider px-1">
              {t("key_observations")}
            </p>
            <div className="space-y-1.5">
              {displayedInsights.map((insight, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-xs text-zinc-400 bg-white/5 p-2 rounded-md"
                >
                  <CheckCircle2 className="size-3.5 text-brand shrink-0 mt-0.5" />
                  <span>{insight}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </MotionCard>
  );
}
