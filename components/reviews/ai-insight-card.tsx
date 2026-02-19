"use client";

import React from "react";
import { Sparkles, Quote, Lightbulb } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AIInsightCardProps {
  /** The main issue/topic that needs attention */
  topic: string;
  /** Percentage of reviews mentioning this issue negatively */
  percentage: number;
  /** Number of times this issue was mentioned */
  mentionCount?: number;
  /** Example complaint quote from a review */
  exampleQuote?: string | null;
  /** Called when user clicks "Get Improvement Plan" */
  onGetPlan?: () => void;
  /** Loading state */
  isLoading?: boolean;
}

export function AIInsightCard({
  topic,
  percentage,
  mentionCount,
  exampleQuote,
  onGetPlan,
  isLoading,
}: AIInsightCardProps): React.JSX.Element {
  const t = useTranslations("review_insights");

  if (isLoading === true) {
    return (
      <div className="bg-zinc-900/30 border border-orange-500 rounded-xl p-4 h-full">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 bg-zinc-700 rounded-lg animate-pulse" />
          <div className="h-4 w-20 bg-zinc-700 rounded animate-pulse" />
        </div>
        <div className="space-y-2 mb-4">
          <div className="h-4 w-full bg-zinc-700 rounded animate-pulse" />
          <div className="h-4 w-3/4 bg-zinc-700 rounded animate-pulse" />
        </div>
        <div className="bg-zinc-800/50 rounded-lg p-3 mb-4">
          <div className="h-3 w-full bg-zinc-700 rounded animate-pulse mb-1" />
          <div className="h-3 w-2/3 bg-zinc-700 rounded animate-pulse" />
        </div>
        <div className="h-9 w-full bg-zinc-700 rounded-lg animate-pulse" />
      </div>
    );
  }

  // If no issue found at all
  // Show insight if there's ANY topic, regardless of percentage
  if ((topic ?? "") === "" || Number.isNaN(percentage)) {
    return (
      <div className="bg-zinc-900/30 border border-orange-500 rounded-xl p-4 h-full">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 bg-emerald-500/20 rounded-lg flex items-center justify-center">
            <Lightbulb className="w-4 h-4 text-emerald-400" />
          </div>
          <h4 className="text-white text-sm font-semibold">
            {t("ai_insight")}
          </h4>
        </div>
        <p className="text-zinc-400 text-sm">{t("no_major_issues")}</p>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900/30 border border-orange-500 rounded-xl p-4 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 bg-primary/20 rounded-lg flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
        <h4 className="text-white text-sm font-semibold">{t("ai_insight")}</h4>
      </div>

      {/* Main Insight */}
      <p className="text-zinc-300 text-sm mb-4">
        <span className="text-red-400 font-semibold">&quot;{topic}&quot;</span>{" "}
        {t("is_your_biggest_problem")}{" "}
        {/* Show count when percentage is too small, otherwise show percentage */}
        {percentage < 1 && mentionCount !== undefined && mentionCount > 0
          ? t("mentioned_in_reviews", { count: mentionCount })
          : t("mentioned_negatively_in", { percentage: percentage.toFixed(0) })}
      </p>

      {/* Example Quote */}
      {(exampleQuote ?? "") !== "" && (
        <div className="bg-zinc-800/50 rounded-lg p-3 mb-4 flex-1">
          <div className="flex items-start gap-2">
            <Quote className="w-3.5 h-3.5 text-zinc-500 mt-0.5 flex-shrink-0" />
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 block mb-1">
                {t("example_complaint")}
              </span>
              <p className="text-zinc-400 text-xs italic line-clamp-2">
                &quot;...{exampleQuote}...&quot;
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Action Button */}
      {onGetPlan !== undefined && onGetPlan !== null && (
        <Button
          onClick={onGetPlan}
          className={cn(
            "w-full bg-primary hover:bg-primary/90 text-black font-medium",
            "flex items-center justify-center gap-2",
          )}
        >
          <Sparkles className="w-4 h-4" />
          {t("get_improvement_plan")}
        </Button>
      )}
    </div>
  );
}
