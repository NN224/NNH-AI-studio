"use client";

import React from "react";
import { TrendingUp, Star, MessageSquare, Award } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface PositivePerformanceCardProps {
  currentRating: number;
  totalReviews: number;
  replyRate: number;
  ratingChange: number;
}

export function PositivePerformanceCard({
  currentRating,
  totalReviews,
  replyRate,
  ratingChange,
}: PositivePerformanceCardProps): React.JSX.Element | null {
  const t = useTranslations("reviews_page");

  // Calculate performance level
  const isExcellent = currentRating >= 4.5;
  const isGood = currentRating >= 4.0;
  const hasHighReplyRate = replyRate >= 90;
  const isImproving = ratingChange > 0;

  // Generate achievement badges
  const achievements = [];
  if (isExcellent) {
    achievements.push({
      icon: Star,
      label: t("achievement_excellent_rating"),
      color: "text-amber-400",
      bgColor: "bg-amber-400/10",
    });
  } else if (isGood) {
    achievements.push({
      icon: Star,
      label: t("achievement_good_rating"),
      color: "text-emerald-400",
      bgColor: "bg-emerald-400/10",
    });
  }

  if (hasHighReplyRate) {
    achievements.push({
      icon: MessageSquare,
      label: t("achievement_high_reply_rate"),
      color: "text-blue-400",
      bgColor: "bg-blue-400/10",
    });
  }

  if (isImproving) {
    achievements.push({
      icon: TrendingUp,
      label: t("achievement_improving"),
      color: "text-green-400",
      bgColor: "bg-green-400/10",
    });
  }

  if (totalReviews >= 100) {
    achievements.push({
      icon: Award,
      label: t("achievement_trusted"),
      color: "text-purple-400",
      bgColor: "bg-purple-400/10",
    });
  }

  if (achievements.length === 0) return null;

  return (
    <div className="bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/20 rounded-xl p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center">
          <Award className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold text-sm">
            {t("great_performance")}
          </h3>
          <p className="text-zinc-400 text-xs">{t("keep_it_up")}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {achievements.map((achievement, index) => (
          <div
            key={index}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full",
              achievement.bgColor,
            )}
          >
            <achievement.icon
              className={cn("w-3.5 h-3.5", achievement.color)}
            />
            <span className={cn("text-xs font-medium", achievement.color)}>
              {achievement.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
