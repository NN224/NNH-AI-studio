"use client";

import { TrendingUp, TrendingDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export interface ReviewTopic {
  emoji: string;
  name: string;
  count: number;
  sentiment: "positive" | "negative" | "neutral";
}

export interface PatternSummary {
  totalPatterns: number;
  unaddressedComplaints: number;
  topComplaints: string[];
  topPraises: string[];
}

interface ReviewInsightsSidebarProps {
  locationId: string;
  hurtingTopics: ReviewTopic[];
  helpingTopics: ReviewTopic[];
  isLoadingTopics?: boolean;
}

export function ReviewInsightsSidebar({
  hurtingTopics,
  helpingTopics,
  isLoadingTopics,
}: ReviewInsightsSidebarProps) {
  const t = useTranslations("review_insights");

  return (
    <div className="w-72 space-y-3 flex-shrink-0">
      {/* What's Hurting You */}
      {isLoadingTopics ? (
        <div className="bg-gradient-to-br from-red-500/5 to-zinc-900 border border-red-500/20 rounded-xl p-4">
          <h4 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-red-400" />
            {t("whats_hurting")}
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
            {t("whats_hurting")}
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
                  {t("n_mentions", { count: topic.count })}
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
            {t("whats_helping")}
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
            {t("whats_helping")}
          </h4>

          <div className="space-y-2.5">
            {helpingTopics.map((topic, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 text-xs">{topic.emoji}</span>
                  <span className="text-zinc-300 text-xs">{topic.name}</span>
                </div>
                <span className="text-emerald-400 text-[10px] font-medium">
                  {t("n_mentions", { count: topic.count })}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
