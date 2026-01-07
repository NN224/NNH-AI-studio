"use client";

import { TrendingUp, TrendingDown, Zap, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface ReviewTopic {
  emoji: string;
  name: string;
  count: number;
  sentiment: "positive" | "negative" | "neutral";
}

interface ReviewInsightsSidebarProps {
  ratingDistribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
  hurtingTopics: ReviewTopic[];
  helpingTopics: ReviewTopic[];
  autoReplyEnabled: boolean;
  onAutoReplyToggle: () => void;
  onSettingsClick?: () => void;
  isLoadingSettings?: boolean;
  isLoadingTopics?: boolean;
}

export function ReviewInsightsSidebar({
  ratingDistribution,
  hurtingTopics,
  helpingTopics,
  autoReplyEnabled,
  onAutoReplyToggle,
  onSettingsClick,
  isLoadingSettings,
  isLoadingTopics,
}: ReviewInsightsSidebarProps) {
  const totalReviews = Object.values(ratingDistribution).reduce(
    (a, b) => a + b,
    0,
  );

  const getBarWidth = (count: number) => {
    if (totalReviews === 0) return 0;
    return (count / totalReviews) * 100;
  };

  return (
    <div className="w-64 space-y-4 flex-shrink-0">
      {/* Rating Distribution */}
      <div className="bg-zinc-900/30 border border-white/10 rounded-xl p-4">
        <h4 className="text-white text-sm font-semibold mb-3">
          Rating Distribution
        </h4>

        <div className="space-y-2">
          {[5, 4, 3, 2, 1].map((rating) => {
            const count =
              ratingDistribution[rating as keyof typeof ratingDistribution];
            const barColor =
              rating >= 4
                ? "bg-emerald-500"
                : rating === 3
                  ? "bg-amber-500"
                  : "bg-red-500";

            return (
              <div key={rating} className="flex items-center gap-2">
                <span className="text-zinc-400 text-[10px] w-6">
                  {rating} ⭐
                </span>
                <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      barColor,
                    )}
                    style={{ width: `${getBarWidth(count)}%` }}
                  />
                </div>
                <span className="text-zinc-500 text-[10px] w-5 text-right">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* What's Hurting You */}
      {isLoadingTopics ? (
        <div className="bg-gradient-to-br from-red-500/5 to-zinc-900 border border-red-500/20 rounded-xl p-4">
          <h4 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-red-400" />
            What&apos;s Hurting You
          </h4>
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between animate-pulse"
              >
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-zinc-700 rounded" />
                  <div className="w-20 h-3 bg-zinc-700 rounded" />
                </div>
                <div className="w-16 h-3 bg-zinc-700 rounded" />
              </div>
            ))}
          </div>
        </div>
      ) : hurtingTopics.length > 0 ? (
        <div className="bg-gradient-to-br from-red-500/5 to-zinc-900 border border-red-500/20 rounded-xl p-4">
          <h4 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-red-400" />
            What&apos;s Hurting You
          </h4>

          <div className="space-y-2.5">
            {hurtingTopics.map((topic, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 text-xs">{topic.emoji}</span>
                  <span className="text-zinc-300 text-xs">{topic.name}</span>
                </div>
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    topic.sentiment === "negative"
                      ? "text-red-400"
                      : "text-amber-400",
                  )}
                >
                  {topic.count} mentions
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* What's Helping You */}
      {isLoadingTopics ? (
        <div className="bg-gradient-to-br from-emerald-500/5 to-zinc-900 border border-emerald-500/20 rounded-xl p-4">
          <h4 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            What&apos;s Helping You
          </h4>
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between animate-pulse"
              >
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-zinc-700 rounded" />
                  <div className="w-20 h-3 bg-zinc-700 rounded" />
                </div>
                <div className="w-16 h-3 bg-zinc-700 rounded" />
              </div>
            ))}
          </div>
        </div>
      ) : helpingTopics.length > 0 ? (
        <div className="bg-gradient-to-br from-emerald-500/5 to-zinc-900 border border-emerald-500/20 rounded-xl p-4">
          <h4 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            What&apos;s Helping You
          </h4>

          <div className="space-y-2.5">
            {helpingTopics.map((topic, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 text-xs">{topic.emoji}</span>
                  <span className="text-zinc-300 text-xs">{topic.name}</span>
                </div>
                <span className="text-emerald-400 text-[10px] font-medium">
                  {topic.count} mentions
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* AI Auto-Reply */}
      <div className="bg-zinc-900/30 border border-white/10 rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Zap
              className={cn(
                "w-4 h-4",
                autoReplyEnabled ? "text-purple-400" : "text-zinc-500",
              )}
            />
            <span className="text-white text-sm font-medium">
              AI Auto-Reply
            </span>
          </div>
          <button
            onClick={onAutoReplyToggle}
            disabled={isLoadingSettings}
            className={cn(
              "relative w-9 h-5 rounded-full transition-colors",
              autoReplyEnabled ? "bg-emerald-500" : "bg-zinc-700",
              isLoadingSettings && "opacity-50 cursor-not-allowed",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform",
                autoReplyEnabled ? "right-0.5" : "left-0.5",
              )}
            />
          </button>
        </div>
        <p className="text-zinc-500 text-[10px]">
          Auto-responds to new reviews using your brand voice
        </p>
        {autoReplyEnabled && onSettingsClick && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onSettingsClick}
            className="w-full mt-2 text-xs text-zinc-400 hover:text-white"
          >
            <Settings2 className="w-3 h-3 mr-1" />
            Configure Rules
          </Button>
        )}
      </div>
    </div>
  );
}
