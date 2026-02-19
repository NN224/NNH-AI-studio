"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface SentimentAnalysisCardProps {
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  isLoading?: boolean;
}

export function SentimentAnalysisCard({
  positiveCount,
  neutralCount,
  negativeCount,
  isLoading,
}: SentimentAnalysisCardProps): React.JSX.Element {
  const t = useTranslations("review_insights");
  const total = positiveCount + neutralCount + negativeCount;

  const getBarHeight = (count: number): number => {
    if (total === 0) return 20; // Minimum height
    const percentage = (count / total) * 100;
    // Scale to a reasonable height range (20-120px)
    return Math.max(20, Math.min(120, percentage * 1.2));
  };

  if (isLoading === true) {
    return (
      <div className="bg-zinc-900/30 border border-orange-500 rounded-xl p-4 h-full">
        <div className="flex items-center justify-between mb-4">
          <div className="h-4 w-32 bg-zinc-700 rounded animate-pulse" />
          <div className="h-3 w-16 bg-zinc-700 rounded animate-pulse" />
        </div>
        <div className="flex items-end justify-center gap-8 h-32">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div
                className="w-16 bg-zinc-700 rounded-t animate-pulse"
                style={{ height: `${40 + i * 20}px` }}
              />
              <div className="h-3 w-12 bg-zinc-700 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900/30 border border-orange-500 rounded-xl p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-white text-sm font-semibold">
          {t("sentiment_analysis")}
        </h4>
        <span className="text-zinc-500 text-xs">{t("all_time")}</span>
      </div>

      {/* Bars */}
      <div className="flex items-end justify-center gap-6 h-36 mb-3">
        {/* Positive */}
        <div className="flex flex-col items-center gap-2">
          <div
            className={cn(
              "w-20 rounded-t transition-all duration-500 bg-emerald-500/80",
            )}
            style={{ height: `${getBarHeight(positiveCount)}px` }}
          />
        </div>

        {/* Neutral */}
        <div className="flex flex-col items-center gap-2">
          <div
            className={cn(
              "w-20 rounded-t transition-all duration-500 bg-zinc-500/80",
            )}
            style={{ height: `${getBarHeight(neutralCount)}px` }}
          />
        </div>

        {/* Negative */}
        <div className="flex flex-col items-center gap-2">
          <div
            className={cn(
              "w-20 rounded-t transition-all duration-500 bg-red-500/80",
            )}
            style={{ height: `${getBarHeight(negativeCount)}px` }}
          />
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span className="text-zinc-400 text-xs">
            {t("positive")} ({positiveCount})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-zinc-500" />
          <span className="text-zinc-400 text-xs">
            {t("neutral")} ({neutralCount})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
          <span className="text-zinc-400 text-xs">
            {t("negative")} ({negativeCount})
          </span>
        </div>
      </div>
    </div>
  );
}
