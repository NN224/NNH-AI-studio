"use client";

/**
 * Shared Profile Score Components
 *
 * Unified score display components used across all pages
 * Uses calculateProfileScore from lib/profile/score-calculator.ts
 */

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  ChevronRight,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import type {
  ProfileScoreResult,
  ProfileImprovement,
} from "@/lib/profile/score-calculator";

// ============================================================================
// Score Colors & Helpers
// ============================================================================

export function getScoreColors(percentage: number) {
  if (percentage >= 90)
    return {
      text: "text-emerald-400",
      bg: "bg-emerald-500",
      border: "border-emerald-500/20",
      fill: "bg-emerald-500/10",
      hex: "#10B981",
    };
  if (percentage >= 70)
    return {
      text: "text-primary",
      bg: "bg-primary",
      border: "border-primary/20",
      fill: "bg-primary/10",
      hex: "#FF6B00",
    };
  if (percentage >= 50)
    return {
      text: "text-amber-400",
      bg: "bg-amber-500",
      border: "border-amber-500/20",
      fill: "bg-amber-500/10",
      hex: "#F59E0B",
    };
  return {
    text: "text-red-400",
    bg: "bg-red-500",
    border: "border-red-500/20",
    fill: "bg-red-500/10",
    hex: "#EF4444",
  };
}

export function getScoreLabel(percentage: number) {
  if (percentage >= 90) return "Excellent";
  if (percentage >= 70) return "Good";
  if (percentage >= 50) return "Needs Work";
  return "Poor";
}

// ============================================================================
// Mini Score Circle (for cards, list items)
// ============================================================================

interface MiniScoreCircleProps {
  percentage: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export function MiniScoreCircle({
  percentage,
  size = "md",
  showLabel = false,
  className,
}: MiniScoreCircleProps) {
  const colors = getScoreColors(percentage);

  const sizes = {
    sm: { container: "w-10 h-10", text: "text-xs", stroke: 4, radius: 16 },
    md: { container: "w-14 h-14", text: "text-sm", stroke: 5, radius: 22 },
    lg: { container: "w-20 h-20", text: "text-xl", stroke: 6, radius: 32 },
  };

  const s = sizes[size];
  const circumference = 2 * Math.PI * s.radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <div className={cn("relative", s.container)}>
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="50%"
            cy="50%"
            r={s.radius}
            stroke="currentColor"
            strokeWidth={s.stroke}
            fill="none"
            className="text-muted"
          />
          <circle
            cx="50%"
            cy="50%"
            r={s.radius}
            stroke={colors.hex}
            strokeWidth={s.stroke}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn("font-bold", colors.text, s.text)}>
            {percentage}
          </span>
        </div>
      </div>
      {showLabel && (
        <span className={cn("text-[10px] font-medium", colors.text)}>
          {getScoreLabel(percentage)}
        </span>
      )}
    </div>
  );
}

// ============================================================================
// Score Badge (inline, compact)
// ============================================================================

interface ScoreBadgeProps {
  percentage: number;
  showIcon?: boolean;
  className?: string;
}

export function ScoreBadge({
  percentage,
  showIcon = true,
  className,
}: ScoreBadgeProps) {
  const colors = getScoreColors(percentage);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
        colors.fill,
        colors.text,
        className,
      )}
    >
      {showIcon &&
        (percentage >= 70 ? (
          <CheckCircle2 className="w-3 h-3" />
        ) : (
          <AlertTriangle className="w-3 h-3" />
        ))}
      {percentage}%
    </span>
  );
}

// ============================================================================
// Profile Score Card (detailed, with breakdown)
// ============================================================================

interface ProfileScoreCardProps {
  score: ProfileScoreResult;
  onImprove?: (improvement: ProfileImprovement) => void;
  compact?: boolean;
  className?: string;
}

export function ProfileScoreCard({
  score,
  onImprove,
  compact = false,
  className,
}: ProfileScoreCardProps) {
  const t = useTranslations("profileScore");
  const colors = getScoreColors(score.percentage);
  const topImprovement = score.improvements[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "rounded-2xl border bg-card/50 overflow-hidden",
        colors.border,
        className,
      )}
    >
      {/* Header with Score */}
      <div className={cn("p-4", compact ? "pb-3" : "p-6 pb-4")}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3
                className={cn(
                  "font-semibold text-foreground",
                  compact ? "text-sm" : "text-lg",
                )}
              >
                {t("profile_score")}
              </h3>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-xs font-medium",
                  colors.fill,
                  colors.text,
                )}
              >
                {getScoreLabel(score.percentage)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {score.stats.completedFields} of {score.stats.totalFields}{" "}
              sections complete
            </p>
          </div>

          {/* Circular Score with Hover Breakdown */}
          <HoverCard openDelay={200}>
            <HoverCardTrigger asChild>
              <div className="cursor-help">
                <MiniScoreCircle
                  percentage={score.percentage}
                  size={compact ? "md" : "lg"}
                />
              </div>
            </HoverCardTrigger>
            <HoverCardContent
              side="left"
              align="start"
              className="w-72 p-0 bg-card border-border"
            >
              <div className="p-3 border-b border-border">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">
                    {t("score_breakdown")}
                  </span>
                  <span className={cn("text-lg font-bold", colors.text)}>
                    {score.percentage}%
                  </span>
                </div>
              </div>
              <div className="p-2 max-h-[280px] overflow-y-auto">
                {score.sections.map((section) => {
                  const sectionPct = Math.round(
                    (section.score / section.maxScore) * 100,
                  );
                  const sectionColors = getScoreColors(sectionPct);
                  return (
                    <div
                      key={section.id}
                      className="flex items-center gap-2 py-1.5 px-1"
                    >
                      {section.status === "complete" ? (
                        <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-muted-foreground shrink-0" />
                      )}
                      <span
                        className={cn(
                          "text-sm flex-1",
                          section.status === "complete"
                            ? "text-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {section.name}
                      </span>
                      <span
                        className={cn("text-xs font-mono", sectionColors.text)}
                      >
                        {sectionPct}%
                      </span>
                    </div>
                  );
                })}
              </div>
              {/* Stats */}
              <div className="p-2 border-t border-border bg-muted/30">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Zap className="w-3 h-3" />
                  <span>
                    Social: {score.stats.socialConnected}/
                    {score.stats.socialTotal} connected
                  </span>
                </div>
              </div>
            </HoverCardContent>
          </HoverCard>
        </div>

        {/* Progress Bar */}
        <div className="mt-3">
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${score.percentage}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className={cn("h-full rounded-full", colors.bg)}
            />
          </div>
        </div>
      </div>

      {/* Top Improvement Suggestion */}
      {topImprovement && score.percentage < 100 && (
        <div
          className={cn(
            "px-4 py-3 border-t",
            "bg-gradient-to-r from-warning/10 via-warning/5 to-transparent",
            "border-warning/20",
          )}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-warning/20">
              <Sparkles className="h-4 w-4 text-warning" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-foreground font-medium">
                {topImprovement.title}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                +{topImprovement.points} points
              </p>
            </div>
            {onImprove && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onImprove(topImprovement)}
                className="shrink-0 text-warning hover:text-warning hover:bg-warning/10"
              >
                Fix
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Improvements Count */}
      {score.improvements.length > 0 && !compact && (
        <div className="px-4 py-2 border-t border-border/50 bg-muted/20">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>
              {score.improvements.length} improvement
              {score.improvements.length > 1 ? "s" : ""} available
            </span>
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ============================================================================
// Health Score Display (combines profile + rating + activity)
// ============================================================================

interface HealthScoreDisplayProps {
  profileScore: ProfileScoreResult;
  rating?: number;
  activityTrend?: number;
  className?: string;
}

export function HealthScoreDisplay({
  profileScore,
  rating = 0,
  activityTrend = 0,
  className,
}: HealthScoreDisplayProps) {
  const t = useTranslations("profileScore");
  // Calculate combined health score
  const healthScore = Math.min(
    100,
    Math.round(
      profileScore.percentage * 0.4 +
        (rating > 0 ? (rating / 5) * 100 * 0.4 : 50 * 0.4) +
        Math.min(100, activityTrend + 50) * 0.2,
    ),
  );

  const colors = getScoreColors(healthScore);

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <MiniScoreCircle percentage={healthScore} size="lg" />
      <div>
        <p className={cn("text-2xl font-bold", colors.text)}>{healthScore}</p>
        <p className="text-xs text-muted-foreground">{t("health_score")}</p>
      </div>
    </div>
  );
}
