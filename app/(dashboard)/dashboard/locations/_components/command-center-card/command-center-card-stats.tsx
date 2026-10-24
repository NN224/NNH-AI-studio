"use client";

import type React from "react";
import type { ReactElement } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Star, Eye, MousePointerClick } from "lucide-react";
import { cn } from "@/lib/utils";
import { getScoreColors } from "../profile-score";
import { StatCard } from "./stat-card";
import { getTrendDirection, formatTrendValue } from "./helpers";
import type { LocationData } from "../location-card";
import type { LocationPerformanceSummary } from "@/app/data/locations";
import type { ProfileScoreResult } from "@/lib/profile/score-calculator";

// Helper to render rating stars
function renderStars(rating: number): ReactElement[] {
  const fullStars = Math.floor(rating);
  return Array.from({ length: 5 }, (_, i) => (
    <Star
      key={`star-${i}`}
      className={cn(
        "w-4 h-4",
        i < fullStars
          ? "text-warning fill-warning-bg"
          : "text-muted-foreground fill-muted-foreground",
      )}
    />
  ));
}

interface CommandCenterCardStatsProps {
  readonly location: LocationData;
  readonly rating: number;
  readonly pendingReviews: number;
  readonly performance: LocationPerformanceSummary | null;
  readonly profileScore: ProfileScoreResult;
}

export function CommandCenterCardStats({
  location,
  rating,
  pendingReviews,
  performance,
  profileScore,
}: CommandCenterCardStatsProps): React.JSX.Element {
  const t = useTranslations("commandCenter");
  const scoreColors = getScoreColors(profileScore.percentage);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-x divide-ui-12/5">
      {/* Rating */}
      <StatCard
        label={t("rating")}
        value={rating > 0 ? rating.toFixed(1) : "—"}
      >
        <div className="flex gap-0.5">{renderStars(rating)}</div>
      </StatCard>

      {/* Reviews */}
      <StatCard
        label={t("reviews")}
        value={location.totalReviewCount ?? 0}
        suffix={t("total")}
      >
        {pendingReviews > 0 && (
          <span className="px-2 py-0.5 bg-warning-bg/20 text-warning text-xs font-medium rounded">
            {pendingReviews} {t("pending")}
          </span>
        )}
      </StatCard>

      {/* Views */}
      <StatCard
        label={t("views")}
        value={
          performance !== null && performance !== undefined
            ? performance.totalViews.toLocaleString()
            : "—"
        }
        suffix="7d"
        trend={getTrendDirection(performance?.viewsTrend)}
        trendValue={formatTrendValue(performance?.viewsTrend)}
      >
        <div className="flex items-center gap-1 text-ui-6">
          <Eye className="w-3 h-3" />
          <span className="text-xs">{t("maps_and_search")}</span>
        </div>
      </StatCard>

      {/* Actions */}
      <StatCard
        label={t("actions")}
        value={
          performance !== null && performance !== undefined
            ? performance.totalActions.toLocaleString()
            : "—"
        }
        suffix="7d"
        trend={getTrendDirection(performance?.actionsTrend)}
        trendValue={formatTrendValue(performance?.actionsTrend)}
      >
        <div className="flex items-center gap-1 text-ui-6">
          <MousePointerClick className="w-3 h-3" />
          <span className="text-xs">{t("calls_clicks_dir")}</span>
        </div>
      </StatCard>

      {/* Profile Score */}
      <div className="p-4 hover:bg-ui-12/5 transition-colors cursor-pointer">
        <div className="flex items-center justify-between mb-2">
          <span className="text-ui-6 text-xs font-medium uppercase tracking-wider">
            {t("profile")}
          </span>
          <span className={cn("text-xs", scoreColors.text)}>
            {profileScore.percentage >= 85 ? t("complete") : t("incomplete")}
          </span>
        </div>
        <div className="flex items-baseline gap-2 mb-2">
          <span className={cn("text-3xl font-bold", scoreColors.text)}>
            {profileScore.percentage}%
          </span>
        </div>
        <div className="h-2 bg-ui-3 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${profileScore.percentage}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className={cn("h-full rounded-full", scoreColors.bg)}
          />
        </div>
      </div>
    </div>
  );
}
