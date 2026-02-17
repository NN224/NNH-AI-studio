"use client";

import {
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  MessageSquare,
  AlertTriangle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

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

interface RatingRecoveryHeroProps {
  currentRating: number;
  totalReviews: number;
  replyRate: number;
  ratingChange?: number;
  ratingDistribution?: RatingDistribution;
  patternSummary?: PatternSummary | null;
}

export function RatingRecoveryHero({
  currentRating,
  totalReviews,
  replyRate,
  ratingChange = 0,
  ratingDistribution,
  patternSummary,
}: RatingRecoveryHeroProps) {
  const t = useTranslations("rating_recovery");
  const tInsights = useTranslations("review_insights");
  const industryAverage = 4.0;
  const ratingDiff = Math.abs(industryAverage - currentRating);
  const isAboveAverage = currentRating >= industryAverage;

  // Calculate progress percentage for circle
  const progressPercent = ((currentRating - 1) / 4) * 100;
  const circumference = 2 * Math.PI * 45;
  const strokeOffset = circumference - (progressPercent / 100) * circumference;

  // Get status badge
  const getStatus = () => {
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
    <div className="bg-zinc-900/30 border border-white/10 rounded-xl p-5">
      <div className="flex items-start gap-6 flex-wrap">
        {/* Left: Rating Circle + Info */}
        <div className="flex items-center gap-5 flex-1 min-w-[300px]">
          {/* Rating Circle */}
          <div className="relative flex-shrink-0">
            <div className="relative w-24 h-24">
              <svg className="w-24 h-24 transform -rotate-90">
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
                    isAboveAverage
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
                <span className="text-3xl font-bold text-white">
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
                {isAboveAverage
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

            <p className="text-zinc-400 text-sm mb-3">
              {isAboveAverage
                ? t("above_average_desc", { stars: ratingDiff.toFixed(1) })
                : t("below_average_desc", { stars: ratingDiff.toFixed(1) })}
            </p>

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
          <div className="flex-shrink-0 w-40">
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
          <div className="flex-shrink-0 w-40">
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
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="text-amber-400 text-xs flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {tInsights("needs_attention")}
                    </span>
                    <span className="text-amber-400 text-xs font-bold">
                      {patternSummary.unaddressedComplaints}
                    </span>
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
