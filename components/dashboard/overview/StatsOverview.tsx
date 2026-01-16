"use client";

import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, MessageCircle, TrendingUp, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

// Rating thresholds for color coding
const RATING_THRESHOLDS = {
  /** Excellent rating - shows green */
  EXCELLENT: 4.5,
  /** Good rating - shows yellow */
  GOOD: 3.5,
} as const;

// ============================================================================
// StatCard - Reusable stat card component
// ============================================================================

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: React.ReactNode;
  icon: LucideIcon;
  iconClassName?: string;
  iconBgClassName: string;
  cardClassName?: string;
  valueClassName?: string;
}

function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  iconClassName,
  iconBgClassName,
  cardClassName,
  valueClassName,
}: StatCardProps) {
  return (
    <Card className={cn("p-4", cardClassName)}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className={cn("text-2xl font-bold mt-1", valueClassName)}>
            {value}
          </p>
          {subtitle}
        </div>
        <div
          className={cn(
            "size-12 rounded-lg flex items-center justify-center",
            iconBgClassName,
          )}
        >
          <Icon className={cn("size-6", iconClassName)} />
        </div>
      </div>
    </Card>
  );
}

// ============================================================================
// StatsOverview - Main component
// ============================================================================

interface StatsOverviewProps {
  /**
   * Number of new reviews in the last 24 hours
   */
  newReviews24h: number;

  /**
   * Number of reviews waiting for a reply
   */
  pendingReplies: number;

  /**
   * Average rating in the last 24 hours (1-5)
   * null if no reviews in the period
   */
  averageRating24h: number | null;

  /**
   * Number of urgent reviews (1-2 stars) that need immediate attention
   */
  urgentReviews: number;
}

/**
 * Stats Overview Component
 *
 * Displays a quick summary bar with key metrics:
 * - New reviews (last 24h)
 * - Pending replies
 * - Average rating
 * - Urgent reviews (1-2 stars)
 *
 * This is a "dumb component" - receives all data via props.
 *
 * @example
 * ```tsx
 * <StatsOverview
 *   newReviews24h={5}
 *   pendingReplies={3}
 *   averageRating24h={4.5}
 *   urgentReviews={1}
 * />
 * ```
 */
export function StatsOverview({
  newReviews24h,
  pendingReplies,
  averageRating24h,
  urgentReviews,
}: StatsOverviewProps) {
  const t = useTranslations("daily_brief");

  // Determine rating color based on average
  const getRatingColor = (rating: number | null) => {
    if (rating === null) return "text-muted-foreground";
    if (rating >= RATING_THRESHOLDS.EXCELLENT) return "text-green-500";
    if (rating >= RATING_THRESHOLDS.GOOD) return "text-yellow-500";
    return "text-red-500";
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* New Reviews */}
      <StatCard
        label={t("new_reviews")}
        value={newReviews24h}
        subtitle={
          <p className="text-xs text-muted-foreground mt-1">
            {t("last_24_hours")}
          </p>
        }
        icon={MessageCircle}
        iconClassName="text-blue-500"
        iconBgClassName="bg-blue-500/10"
      />

      {/* Pending Replies */}
      <StatCard
        label={t("pending_replies")}
        value={pendingReplies}
        subtitle={
          pendingReplies > 0 ? (
            <Badge variant="outline" className="mt-1 text-xs">
              {t("action_needed")}
            </Badge>
          ) : undefined
        }
        icon={TrendingUp}
        iconClassName="text-orange-500"
        iconBgClassName="bg-orange-500/10"
      />

      {/* Average Rating */}
      <StatCard
        label={t("average_rating")}
        value={
          averageRating24h !== null
            ? averageRating24h.toFixed(1)
            : t("not_available")
        }
        valueClassName={getRatingColor(averageRating24h)}
        subtitle={
          <p className="text-xs text-muted-foreground mt-1">
            {t("last_24_hours")}
          </p>
        }
        icon={Star}
        iconClassName="text-yellow-500 fill-yellow-500"
        iconBgClassName="bg-yellow-500/10"
      />

      {/* Urgent Reviews */}
      <StatCard
        label={t("urgent_reviews")}
        value={urgentReviews}
        valueClassName={urgentReviews > 0 ? "text-red-500" : "text-green-500"}
        cardClassName={
          urgentReviews > 0
            ? "border-red-500/30 bg-gradient-to-br from-red-950/20 to-zinc-900/50"
            : undefined
        }
        subtitle={
          urgentReviews > 0 ? (
            <Badge variant="destructive" className="mt-1 text-xs">
              {t("needs_attention")}
            </Badge>
          ) : (
            <p className="text-xs text-muted-foreground mt-1">
              {t("all_good")}
            </p>
          )
        }
        icon={AlertCircle}
        iconClassName={urgentReviews > 0 ? "text-red-500" : "text-green-500"}
        iconBgClassName={
          urgentReviews > 0 ? "bg-red-500/20 animate-pulse" : "bg-green-500/10"
        }
      />
    </div>
  );
}
