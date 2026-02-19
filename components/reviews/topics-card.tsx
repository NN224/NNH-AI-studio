"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { ChevronRight, TrendingUp, TrendingDown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface TopicItem {
  name: string;
  count: number;
  sentiment: "positive" | "negative" | "mixed";
  emoji?: string;
}

interface TopicsCardProps {
  topics: TopicItem[];
  isLoading?: boolean;
  onViewAll?: () => void;
  /** Card variant: positive shows "What's Helping", negative shows "What's Hurting" */
  variant?: "positive" | "negative" | "mixed";
  /** Called when user clicks "Get Plan" on a negative topic */
  onGetPlan?: (topic: TopicItem) => void;
}

export function TopicsCard({
  topics,
  isLoading,
  onViewAll,
  variant = "mixed",
  onGetPlan,
}: TopicsCardProps): React.JSX.Element {
  const t = useTranslations("review_insights");

  // Find max count for bar width calculation
  const maxCount = Math.max(...topics.map((t) => t.count), 1);

  const getSentimentColor = (sentiment: TopicItem["sentiment"]): string => {
    switch (sentiment) {
      case "positive":
        return "bg-emerald-500";
      case "negative":
        return "bg-red-500";
      case "mixed":
        return "bg-amber-500";
    }
  };

  const getSentimentTextColor = (sentiment: TopicItem["sentiment"]): string => {
    switch (sentiment) {
      case "positive":
        return "text-emerald-400";
      case "negative":
        return "text-red-400";
      case "mixed":
        return "text-amber-400";
    }
  };

  const getSentimentLabel = (sentiment: TopicItem["sentiment"]): string => {
    switch (sentiment) {
      case "positive":
        return t("positive");
      case "negative":
        return t("negative");
      case "mixed":
        return t("mixed");
    }
  };

  if (isLoading === true) {
    return (
      <div className="bg-zinc-900/30 border border-orange-500 rounded-xl p-3">
        <div className="flex items-center justify-between mb-2.5">
          <div className="h-4 w-36 bg-zinc-700 rounded animate-pulse" />
          <div className="h-3 w-16 bg-zinc-700 rounded animate-pulse" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="h-3 w-24 bg-zinc-700 rounded animate-pulse" />
                <div className="h-3 w-16 bg-zinc-700 rounded animate-pulse" />
              </div>
              <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-zinc-700 rounded-full animate-pulse"
                  style={{ width: `${30 + i * 15}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Get title and icon based on variant
  const getVariantConfig = (): {
    title: string;
    Icon: typeof TrendingUp | typeof TrendingDown | null;
    iconColor: string;
    borderColor: string;
    bgGradient: string;
  } => {
    switch (variant) {
      case "positive":
        return {
          title: t("whats_helping"),
          Icon: TrendingUp,
          iconColor: "text-emerald-400",
          borderColor: "border-emerald-500/20",
          bgGradient: "from-emerald-500/5",
        };
      case "negative":
        return {
          title: t("whats_hurting"),
          Icon: TrendingDown,
          iconColor: "text-red-400",
          borderColor: "border-red-500/20",
          bgGradient: "from-red-500/5",
        };
      default:
        return {
          title: t("what_people_talk_about"),
          Icon: null,
          iconColor: "",
          borderColor: "border-orange-500",
          bgGradient: "",
        };
    }
  };

  const config = getVariantConfig();

  return (
    <div
      className={cn(
        "rounded-xl p-3",
        variant === "mixed"
          ? "bg-zinc-900/30 border border-orange-500"
          : `bg-gradient-to-br ${config.bgGradient} to-zinc-900 border border-orange-500`,
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2.5">
        <h4 className="text-white text-sm font-semibold flex items-center gap-2">
          {config.Icon && (
            <config.Icon className={cn("w-4 h-4", config.iconColor)} />
          )}
          {config.title}
        </h4>
        {onViewAll && (
          <button
            onClick={onViewAll}
            className="text-primary text-xs font-medium flex items-center gap-0.5 hover:underline"
          >
            {t("view_all")}
            <ChevronRight className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Topics List */}
      {topics.length === 0 ? (
        <div className="text-center py-4">
          {variant === "negative" ? (
            <>
              <p className="text-emerald-400 text-xs mb-1">
                {t("no_issues_detected")}
              </p>
              <p className="text-zinc-500 text-[10px]">
                {t("keep_up_good_work")}
              </p>
            </>
          ) : (
            <>
              <p className="text-zinc-500 text-xs mb-1">{t("no_topics_yet")}</p>
              <p className="text-zinc-600 text-[10px]">
                {t("topics_will_appear")}
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {topics.slice(0, 4).map((topic, index) => (
            <div key={index} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-zinc-300 text-xs flex items-center gap-1.5">
                  {(topic.emoji ?? "") !== "" && <span>{topic.emoji}</span>}
                  {topic.name}
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-[10px] font-medium",
                      getSentimentTextColor(topic.sentiment),
                    )}
                  >
                    {topic.count} {getSentimentLabel(topic.sentiment)}
                  </span>
                  {/* Show Get Plan button for top negative topic */}
                  {variant === "negative" && index === 0 && onGetPlan && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onGetPlan(topic)}
                      className="h-5 px-1.5 text-[10px] text-primary hover:text-primary/80 hover:bg-primary/10"
                    >
                      <Sparkles className="w-3 h-3 mr-0.5" />
                      {t("get_plan")}
                    </Button>
                  )}
                </div>
              </div>
              <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    getSentimentColor(topic.sentiment),
                  )}
                  style={{ width: `${(topic.count / maxCount) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
