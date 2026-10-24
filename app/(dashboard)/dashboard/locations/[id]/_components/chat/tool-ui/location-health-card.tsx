"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  HeartPulse,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LocationHealthCardProps {
  health: {
    totalReviews: number;
    averageRating: number;
    unrepliedCount: number;
    recentReviews: number;
    negativeUnreplied: number;
    positiveReviews: number;
    ratingTrend: "improving" | "declining" | "stable";
  };
  urgentIssues: Array<{
    type: string;
    message: string;
    severity: "high" | "medium" | "low";
  }>;
  message: string;
}

/**
 * LocationHealthCard Component
 *
 * Displays location health audit results with key metrics, trends, and urgent issues.
 * Shows review statistics, rating trends, and actionable findings.
 *
 * @param props - LocationHealthCardProps
 * @param props.health - Health summary object containing totalReviews, averageRating, unrepliedCount,
 *                       recentReviews, negativeUnreplied, positiveReviews, and ratingTrend
 * @param props.urgentIssues - Array of urgent issue objects with type, message, and severity (high/medium/low)
 * @param props.message - Optional UI message to display above the stats
 * @returns React.ReactElement - Rendered location health card with animation
 *
 * @example
 * ```tsx
 * <LocationHealthCard
 *   health={{
 *     totalReviews: 150,
 *     averageRating: 4.5,
 *     unrepliedCount: 2,
 *     ratingTrend: "improving"
 *   }}
 *   urgentIssues={[
 *     { type: "negative_unreplied", message: "2 negative reviews need replies", severity: "high" }
 *   ]}
 *   message="Your location is performing well"
 * />
 * ```
 */
export function LocationHealthCard({
  health,
  urgentIssues,
  message,
}: LocationHealthCardProps): React.ReactElement {
  const t = useTranslations("agent");
  const summaryMessage =
    urgentIssues.length > 0
      ? t("location_health_attention_needed", { count: urgentIssues.length })
      : t("all_systems_optimized");

  const trendIcons = {
    improving: {
      icon: TrendingUp,
      color: "text-success",
      label: t("trend_improving"),
    },
    declining: {
      icon: TrendingDown,
      color: "text-danger",
      label: t("trend_declining"),
    },
    stable: {
      icon: Minus,
      color: "text-muted-foreground",
      label: t("trend_stable"),
    },
  } as const;

  const trendKey =
    health.ratingTrend in trendIcons
      ? (health.ratingTrend as keyof typeof trendIcons)
      : "stable";
  const trend = trendIcons[trendKey];
  const TrendIcon = trend.icon;
  const getIssueMessage = (issue: {
    type: string;
    message: string;
  }): string => {
    switch (issue.type) {
      case "negative_unreplied":
        return t("location_health_issue_negative_unreplied", {
          count: health.negativeUnreplied,
        });
      case "low_rating":
        return t("location_health_issue_low_rating", {
          rating: health.averageRating.toFixed(1),
        });
      case "declining_trend":
        return t("location_health_issue_declining_trend");
      case "many_unreplied":
        return t("location_health_issue_many_unreplied", {
          count: health.unrepliedCount,
        });
      default:
        return issue.message;
    }
  };

  const MotionCard = motion(Card);

  return (
    <MotionCard
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      {/* Header */}
      <CardHeader className="border-b border-ui-12/5 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-ui-3 flex items-center justify-center">
              <HeartPulse className="size-4 text-ui-8" />
            </div>
            <h4 className="text-sm font-semibold text-ui-12">
              {t("location_health_audit")}
            </h4>
          </div>
          <Badge variant="outline" className={trend.color}>
            <TrendIcon className="size-3" />
            {trend.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {/* Main Message */}
        <Card size="compact" className="p-3">
          <p className="text-sm text-ui-8 leading-relaxed">
            {summaryMessage || message}
          </p>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2">
          <Card size="compact" className="p-2 text-center">
            <p className="text-xs text-muted-foreground mb-1">{t("score")}</p>
            <p className="text-lg font-semibold tabular-nums text-ui-12">
              {health.averageRating}
            </p>
          </Card>
          <Card size="compact" className="p-2 text-center">
            <p className="text-xs text-muted-foreground mb-1">{t("pending")}</p>
            <p
              className={cn(
                "text-lg font-semibold tabular-nums",
                health.unrepliedCount > 0
                  ? "text-danger"
                  : "text-muted-foreground",
              )}
            >
              {health.unrepliedCount}
            </p>
          </Card>
          <Card size="compact" className="p-2 text-center">
            <p className="text-xs text-muted-foreground mb-1">{t("recent")}</p>
            <p className="text-lg font-semibold tabular-nums text-ui-12">
              {health.recentReviews}
            </p>
          </Card>
        </div>

        {/* Urgent Issues */}
        {urgentIssues.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground px-1">
              {t("urgent_findings")}
            </p>
            <ul className="space-y-1.5">
              {urgentIssues.map((issue, i) => (
                <li
                  key={i}
                  data-testid={`urgent-issue-${i}`}
                  className="flex items-start gap-2 px-1 text-xs text-foreground"
                >
                  <AlertTriangle
                    className={cn(
                      "size-3.5 shrink-0 mt-0.5",
                      issue.severity === "high"
                        ? "text-danger"
                        : "text-warning",
                    )}
                  />
                  <span>{getIssueMessage(issue)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Success State */}
        {urgentIssues.length === 0 && (
          <div className="flex items-center gap-2 px-1 text-xs text-success">
            <CheckCircle2 className="size-3.5" />
            <span>{t("all_systems_optimized")}</span>
          </div>
        )}
      </CardContent>
    </MotionCard>
  );
}
