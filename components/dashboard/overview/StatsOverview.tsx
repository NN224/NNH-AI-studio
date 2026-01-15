"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, MessageCircle, TrendingUp, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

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
    if (rating >= 4.5) return "text-green-500";
    if (rating >= 3.5) return "text-yellow-500";
    return "text-red-500";
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* New Reviews */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              {t("new_reviews")}
            </p>
            <p className="text-2xl font-bold mt-1">{newReviews24h}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {t("last_24_hours")}
            </p>
          </div>
          <div className="size-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
            <MessageCircle className="size-6 text-blue-500" />
          </div>
        </div>
      </Card>

      {/* Pending Replies */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              {t("pending_replies")}
            </p>
            <p className="text-2xl font-bold mt-1">{pendingReplies}</p>
            {pendingReplies > 0 && (
              <Badge variant="outline" className="mt-1 text-xs">
                {t("action_needed")}
              </Badge>
            )}
          </div>
          <div className="size-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
            <TrendingUp className="size-6 text-orange-500" />
          </div>
        </div>
      </Card>

      {/* Average Rating */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              {t("average_rating")}
            </p>
            <p
              className={cn(
                "text-2xl font-bold mt-1",
                getRatingColor(averageRating24h),
              )}
            >
              {averageRating24h !== null ? averageRating24h.toFixed(1) : "N/A"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {t("last_24_hours")}
            </p>
          </div>
          <div className="size-12 rounded-lg bg-yellow-500/10 flex items-center justify-center">
            <Star className="size-6 text-yellow-500 fill-yellow-500" />
          </div>
        </div>
      </Card>

      {/* Urgent Reviews */}
      <Card
        className={cn(
          "p-4",
          urgentReviews > 0 &&
            "border-red-500/30 bg-gradient-to-br from-red-950/20 to-zinc-900/50",
        )}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              {t("urgent_reviews")}
            </p>
            <p
              className={cn(
                "text-2xl font-bold mt-1",
                urgentReviews > 0 ? "text-red-500" : "text-green-500",
              )}
            >
              {urgentReviews}
            </p>
            {urgentReviews > 0 ? (
              <Badge variant="destructive" className="mt-1 text-xs">
                {t("needs_attention")}
              </Badge>
            ) : (
              <p className="text-xs text-muted-foreground mt-1">
                {t("all_good")}
              </p>
            )}
          </div>
          <div
            className={cn(
              "size-12 rounded-lg flex items-center justify-center",
              urgentReviews > 0
                ? "bg-red-500/20 animate-pulse"
                : "bg-green-500/10",
            )}
          >
            <AlertCircle
              className={cn(
                "size-6",
                urgentReviews > 0 ? "text-red-500" : "text-green-500",
              )}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
