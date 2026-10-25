"use client";

import type React from "react";
import type { ReactElement } from "react";
import { useTranslations } from "next-intl";
import {
  Star,
  Eye,
  MousePointerClick,
  MessageSquare,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getScoreColors } from "../profile-score";
import { formatTrendValue } from "./helpers";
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
        "size-3.5",
        i < fullStars
          ? "text-warning fill-warning-bg"
          : "text-muted-foreground/30 fill-muted-foreground/10",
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
    <div className="px-4 pb-3 space-y-3">
      {/* Row 1: Rating & Pending Reviews alert */}
      <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border border-border/50">
        <div className="flex items-center gap-2">
          <span className="text-base font-bold tabular-nums text-foreground">
            {rating > 0 ? rating.toFixed(1) : "—"}
          </span>
          <div className="flex gap-0.5">{renderStars(rating)}</div>
          <span className="text-2xs text-muted-foreground">
            ({location.totalReviewCount ?? 0} {t("reviews")})
          </span>
        </div>

        <div>
          {pendingReviews > 0 ? (
            <span className="px-2 py-0.5 rounded-full text-2xs font-semibold bg-warning-bg/15 text-warning border border-warning-border/30 flex items-center gap-1">
              <MessageSquare className="size-3" />
              <span>
                {pendingReviews} {t("pending")}
              </span>
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-2xs font-medium text-success bg-success-bg/10 flex items-center gap-1">
              <Check className="size-3" />
              <span>{t("status_all_good")}</span>
            </span>
          )}
        </div>
      </div>

      {/* Row 2: 7-day Performance Tiles */}
      <div className="grid grid-cols-2 gap-2">
        {/* Views */}
        <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50">
          <div className="flex items-center justify-between text-2xs text-muted-foreground mb-1">
            <span className="flex items-center gap-1">
              <Eye className="size-3 shrink-0" />
              <span>{t("views")} (7d)</span>
            </span>
            {performance?.viewsTrend !== undefined &&
              performance?.viewsTrend !== null && (
                <span
                  className={cn(
                    "font-medium text-2xs tabular-nums",
                    performance.viewsTrend >= 0
                      ? "text-success"
                      : "text-danger",
                  )}
                >
                  {formatTrendValue(performance.viewsTrend)}
                </span>
              )}
          </div>
          <div className="text-lg font-bold text-foreground tabular-nums">
            {performance ? performance.totalViews.toLocaleString() : "—"}
          </div>
        </div>

        {/* Actions */}
        <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50">
          <div className="flex items-center justify-between text-2xs text-muted-foreground mb-1">
            <span className="flex items-center gap-1">
              <MousePointerClick className="size-3 shrink-0" />
              <span>{t("actions")} (7d)</span>
            </span>
            {performance?.actionsTrend !== undefined &&
              performance?.actionsTrend !== null && (
                <span
                  className={cn(
                    "font-medium text-2xs tabular-nums",
                    performance.actionsTrend >= 0
                      ? "text-success"
                      : "text-danger",
                  )}
                >
                  {formatTrendValue(performance.actionsTrend)}
                </span>
              )}
          </div>
          <div className="text-lg font-bold text-foreground tabular-nums">
            {performance ? performance.totalActions.toLocaleString() : "—"}
          </div>
        </div>
      </div>

      {/* Row 3: Profile Score Bar */}
      <div className="pt-1">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-muted-foreground text-2xs">{t("profile")}</span>
          <span
            className={cn(
              "text-2xs font-semibold tabular-nums",
              scoreColors.text,
            )}
          >
            {profileScore.percentage}%{" "}
            <span className="text-muted-foreground font-normal">
              {profileScore.percentage >= 85
                ? `(${t("complete")})`
                : `(${t("incomplete")})`}
            </span>
          </span>
        </div>
        <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              scoreColors.bg,
            )}
            style={{ width: `${profileScore.percentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}
