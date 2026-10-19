"use client";

import React from "react";
import {
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  MessageSquare,
  AlertTriangle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { fiveStarReviewsNeeded } from "@/lib/reviews/rating-math";

interface RatingDistribution {
  5: number;
  4: number;
  3: number;
  2: number;
  1: number;
}

interface PatternSummary {
  totalPatterns: number;
  unaddressedComplaints: number;
  topComplaints: string[];
  topPraises: string[];
}

interface UnaddressedComplaint {
  id: string;
  topic: string;
  emoji: string;
  displayName: string;
  occurrenceCount: number;
  severity: string | null;
}

interface RatingRecoveryHeroProps {
  currentRating: number;
  totalReviews: number;
  replyRate: number;
  ratingChange?: number;
  ratingDistribution?: RatingDistribution;
  patternSummary?: PatternSummary | null;
  unaddressedComplaints?: UnaddressedComplaint[];
}

export function RatingRecoveryHero({
  currentRating,
  totalReviews,
  replyRate,
  ratingChange = 0,
  ratingDistribution,
  patternSummary,
  unaddressedComplaints = [],
}: RatingRecoveryHeroProps): React.JSX.Element {
  const t = useTranslations("rating_recovery");
  const tInsights = useTranslations("review_insights");

  // Next 0.1 step target capped at 4.8; null if already >= 4.8
  const targetRating =
    currentRating < 4.8
      ? Math.min(
          4.8,
          (Math.floor(Math.round(currentRating * 100) / 10) + 1) / 10,
        )
      : null;
  const reviewsNeeded =
    targetRating !== null
      ? fiveStarReviewsNeeded(currentRating, totalReviews, targetRating)
      : null;

  // Calculate progress percentage for circle
  const progressPercent = ((currentRating - 1) / 4) * 100;
  const circumference = 2 * Math.PI * 45;
  const strokeOffset = circumference - (progressPercent / 100) * circumference;

  // Get status badge
  const getStatus = (): { label: string; color: string } => {
    if (currentRating >= 4.5)
      return { label: t("excellent"), color: "emerald" };
    if (currentRating >= 4.0) return { label: t("good"), color: "emerald" };
    if (currentRating >= 3.5) return { label: t("average"), color: "amber" };
    if (currentRating >= 3.0)
      return { label: t("below_average"), color: "amber" };
    return { label: t("needs_work"), color: "red" };
  };
  const status = getStatus();

  // Calculate max for distribution bars
  const maxDistribution = ratingDistribution
    ? Math.max(...Object.values(ratingDistribution), 1)
    : 1;

  return (
    <div className="bg-zinc-900/30 border rounded-xl p-4">
      <div className="flex items-start gap-4 flex-wrap">
        {/* Left: Rating Circle + Info */}
        <div className="flex items-center gap-4 flex-1 min-w-[300px]">
          {/* Rating Circle */}
          <div className="relative flex-shrink-0">
            <div className="relative w-20 h-20">
              <svg
                className="w-20 h-20 transform -rotate-90"
                viewBox="0 0 96 96"
              >
                <circle
                  cx="48"
                  cy="48"
                  r="45"
                  stroke="#3f3f46"
                  strokeWidth="6"
                  fill="none"
                />
                <circle
                  cx="48"
                  cy="48"
                  r="45"
                  stroke={
                    currentRating >= 4.0
                      ? "#10b981"
                      : currentRating >= 3.0
                        ? "#f59e0b"
                        : "#ef4444"
                  }
                  strokeWidth="6"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="round"
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-white">
                  {currentRating.toFixed(1)}
                </span>
                <div className="flex gap-0.5 mt-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className={cn(
                        "w-2.5 h-2.5",
                        star <= Math.round(currentRating)
                          ? "text-amber-400"
                          : "text-zinc-600",
                      )}
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Title & Description */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h2 className="text-lg font-bold text-white">
                {currentRating >= 4.0
                  ? t("rating_great")
                  : t("rating_needs_recovery")}
              </h2>
              <span
                className={cn(
                  "px-2 py-0.5 text-xs font-medium rounded-full",
                  status.color === "emerald" &&
                    "bg-emerald-500/20 text-emerald-400",
                  status.color === "amber" && "bg-amber-500/20 text-amber-400",
                  status.color === "red" && "bg-red-500/20 text-red-400",
                )}
              >
                {status.label}
              </span>
            </div>

            {targetRating !== null && reviewsNeeded !== null && (
              <p className="text-zinc-400 text-sm mb-2">
                {t.has("reviews_to_reach_target")
                  ? t("reviews_to_reach_target", {
                      count: reviewsNeeded,
                      target: targetRating.toFixed(1),
                    })
                  : `${reviewsNeeded} five-star ${reviewsNeeded === 1 ? "review" : "reviews"} to reach ${targetRating.toFixed(1)}`}
              </p>
            )}

            {/* Stats Row */}
            <div className="flex items-center gap-4 text-sm flex-wrap">
              {ratingChange !== 0 && (
                <div
                  className={cn(
                    "flex items-center gap-1",
                    ratingChange > 0 ? "text-emerald-400" : "text-red-400",
                  )}
                >
                  {ratingChange > 0 ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : (
                    <TrendingDown className="w-4 h-4" />
                  )}
                  <span className="font-medium">
                    {ratingChange > 0 ? "+" : ""}
                    {ratingChange.toFixed(1)} {t("this_month")}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-1.5 text-zinc-400">
                <CheckCircle2 className="w-4 h-4 text-zinc-500" />
                <span>
                  {totalReviews} {t("total_reviews")}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-zinc-400">
                <MessageSquare className="w-4 h-4 text-zinc-500" />
                <span>
                  {replyRate}% {t("response_rate")}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Middle: Rating Distribution */}
        {ratingDistribution && (
          <div className="flex-shrink-0 w-36">
            <p className="text-zinc-500 text-xs font-medium uppercase tracking-wider mb-2">
              {t("rating_distribution")}
            </p>
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count =
                  ratingDistribution[rating as keyof RatingDistribution];
                const barWidth = (count / maxDistribution) * 100;
                const barColor =
                  rating >= 4
                    ? "bg-emerald-500"
                    : rating === 3
                      ? "bg-amber-500"
                      : "bg-red-500";

                return (
                  <div key={rating} className="flex items-center gap-2">
                    <span className="text-zinc-400 text-xs w-3">{rating}</span>
                    <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          barColor,
                        )}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <span className="text-zinc-500 text-xs w-6 text-right">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Right: Pattern Analysis */}
        {patternSummary && (
          <div className="flex-shrink-0 w-36">
            <p className="text-zinc-500 text-xs font-medium uppercase tracking-wider mb-2">
              {tInsights("pattern_analysis")}
            </p>
            {patternSummary.totalPatterns > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400 text-xs">
                    {tInsights("complaints")}
                  </span>
                  <span className="text-red-400 text-xs font-medium">
                    {patternSummary.topComplaints.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400 text-xs">
                    {tInsights("praises")}
                  </span>
                  <span className="text-emerald-400 text-xs font-medium">
                    {patternSummary.topPraises.length}
                  </span>
                </div>
                {patternSummary.unaddressedComplaints > 0 && (
                  <div className="mt-2 p-2 rounded-lg bg-amber-500/15 border border-amber-500/30">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-amber-400 text-xs font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {tInsights("needs_attention")}
                      </span>
                      <span className="bg-amber-500 text-black text-xs font-bold px-2 py-0.5 rounded-full">
                        {patternSummary.unaddressedComplaints}
                      </span>
                    </div>
                    {unaddressedComplaints.length > 0 && (
                      <div className="space-y-1">
                        {unaddressedComplaints.slice(0, 3).map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between"
                          >
                            <span className="text-zinc-300 text-[10px] flex items-center gap-1">
                              <span>{c.emoji}</span>
                              {c.displayName}
                            </span>
                            <span className="text-red-400 text-[10px]">
                              {c.occurrenceCount}x
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-zinc-500 text-xs">
                {tInsights("no_patterns_yet")}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
