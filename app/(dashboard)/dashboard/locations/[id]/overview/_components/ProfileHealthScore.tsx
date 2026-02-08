"use client";

/**
 * Profile Health Score Component
 *
 * Shows a circular progress indicator with the profile optimization score.
 * Calculates score based on profile completeness and provides improvement suggestions.
 */

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  AlertCircle,
  Phone,
  Globe,
  FileText,
  Clock,
  Image,
  Share2,
  Tag,
  MapPin,
} from "lucide-react";
import { CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { LocationDetail } from "@/app/data/locations";

// ============================================================================
// Constants
// ============================================================================

/**
 * Health score thresholds for categorization
 * These thresholds determine the color, gradient, and status message
 */
const SCORE_EXCELLENT = 90; // 90+ = Excellent
const SCORE_GREAT = 80; // 80-89 = Great
const SCORE_GOOD = 60; // 60-79 = Good
const SCORE_NEEDS_WORK = 40; // 40-59 = Needs Work
// Below 40 = Needs Attention

// ============================================================================
// Types
// ============================================================================

interface ProfileHealthScoreProps {
  location: LocationDetail;
  className?: string;
}

interface HealthItem {
  key: string;
  label: string;
  icon: React.ElementType;
  completed: boolean;
  priority: "high" | "medium" | "low";
}

// ============================================================================
// Health Score Calculator
// ============================================================================

function calculateHealthScore(location: LocationDetail): {
  score: number;
  items: HealthItem[];
  completedCount: number;
  totalCount: number;
} {
  const items: HealthItem[] = [
    // High Priority (Essential)
    {
      key: "phone",
      label: "phone_number",
      icon: Phone,
      completed: Boolean(location.phone),
      priority: "high",
    },
    {
      key: "website",
      label: "website",
      icon: Globe,
      completed: Boolean(location.websiteUrl),
      priority: "high",
    },
    {
      key: "description",
      label: "description",
      icon: FileText,
      completed:
        Boolean(location.description) &&
        location.description !== null &&
        location.description.length > 50,
      priority: "high",
    },
    {
      key: "hours",
      label: "business_hours",
      icon: Clock,
      completed: Boolean(location.regularHours),
      priority: "high",
    },
    {
      key: "address",
      label: "address",
      icon: MapPin,
      completed: Boolean(location.address?.addressLines?.length),
      priority: "high",
    },

    // Medium Priority (Important)
    {
      key: "logo",
      label: "logo",
      icon: Image,
      completed: Boolean(location.logoUrl),
      priority: "medium",
    },
    {
      key: "cover",
      label: "cover_photo",
      icon: Image,
      completed: Boolean(location.coverUrl),
      priority: "medium",
    },
    {
      key: "category",
      label: "primary_category",
      icon: Tag,
      completed: Boolean(location.primaryCategory),
      priority: "medium",
    },

    // Low Priority (Nice to have)
    {
      key: "additional_categories",
      label: "additional_categories",
      icon: Tag,
      completed:
        Boolean(location.additionalCategories) &&
        location.additionalCategories !== null &&
        location.additionalCategories.length > 0,
      priority: "low",
    },
    {
      key: "social",
      label: "social_profiles",
      icon: Share2,
      completed:
        Boolean(location.socialProfiles) &&
        location.socialProfiles !== null &&
        Object.values(location.socialProfiles).some((v) => Boolean(v)),
      priority: "low",
    },
  ];

  const completedCount = items.filter((item) => item.completed).length;
  const totalCount = items.length;

  // Weighted score: high priority items worth more
  const getPriorityWeight = (priority: "high" | "medium" | "low"): number => {
    if (priority === "high") return 3;
    if (priority === "medium") return 2;
    return 1;
  };

  let weightedScore = 0;
  let totalWeight = 0;

  items.forEach((item) => {
    const weight = getPriorityWeight(item.priority);
    totalWeight += weight;
    if (item.completed) {
      weightedScore += weight;
    }
  });

  const score = Math.round((weightedScore / totalWeight) * 100);

  return { score, items, completedCount, totalCount };
}

// ============================================================================
// Circular Progress Component
// ============================================================================

function CircularProgress({
  score,
  label,
  size = 120,
  strokeWidth = 8,
}: {
  score: number;
  label: string;
  size?: number;
  strokeWidth?: number;
}): React.JSX.Element {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (score / 100) * circumference;

  // Color based on score
  const getColor = (score: number): string => {
    if (score >= SCORE_GREAT) return "text-emerald-500";
    if (score >= SCORE_GOOD) return "text-amber-500";
    return "text-red-500";
  };

  const getGradientId = (score: number): string => {
    if (score >= SCORE_GREAT) return "gradient-green";
    if (score >= SCORE_GOOD) return "gradient-amber";
    return "gradient-red";
  };

  const titleId = `health-score-${score}`;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        className="transform -rotate-90"
        width={size}
        height={size}
        role="img"
        aria-labelledby={titleId}
      >
        <title id={titleId}>
          {label}: {score}% complete
        </title>
        <defs>
          <linearGradient id="gradient-green" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
          <linearGradient id="gradient-amber" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#fbbf24" />
          </linearGradient>
          <linearGradient id="gradient-red" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#f87171" />
          </linearGradient>
        </defs>

        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-zinc-800"
        />

        {/* Progress circle */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${getGradientId(score)})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </svg>

      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className={cn("text-3xl font-bold", getColor(score))}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.3 }}
        >
          {score}%
        </motion.span>
        <span className="text-xs text-zinc-500">{label}</span>
      </div>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function ProfileHealthScore({
  location,
  className,
}: ProfileHealthScoreProps): React.JSX.Element {
  const t = useTranslations("profile_health");

  const { score, items, completedCount, totalCount } = useMemo(
    () => calculateHealthScore(location),
    [location],
  );

  // Get incomplete high-priority items for suggestions
  const suggestions = useMemo(
    () =>
      items
        .filter((item) => !item.completed && item.priority === "high")
        .slice(0, 3),
    [items],
  );

  // Get status message based on score
  const getStatusMessage = (score: number): string => {
    if (score >= SCORE_EXCELLENT) return t("status_excellent");
    if (score >= SCORE_GREAT) return t("status_great");
    if (score >= SCORE_GOOD) return t("status_good");
    if (score >= SCORE_NEEDS_WORK) return t("status_needs_work");
    return t("status_needs_attention");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn("h-full", className)}
    >
      <motion.div
        whileHover={{ scale: 1.01 }}
        className="h-full border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl shadow-xl p-6 relative overflow-hidden group"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none group-hover:from-brand/10 transition-colors duration-500" />
        <div className="relative z-10">
          <CardTitle className="text-base flex items-center justify-between">
            <span>{t("title")}</span>
            <span className="text-xs text-zinc-500 font-normal">
              {completedCount}/{totalCount} {t("complete")}
            </span>
          </CardTitle>
        </div>

        <div className="space-y-4 relative z-10">
          {/* Score Circle */}
          <div className="flex items-center gap-6">
            <CircularProgress score={score} label={t("optimized")} />

            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium text-zinc-200">
                {getStatusMessage(score)}
              </p>
              <p className="text-xs text-zinc-500">
                {score >= SCORE_GREAT
                  ? t("message_high_score")
                  : t("message_improve_score")}
              </p>
            </div>
          </div>

          {/* Suggestions for incomplete items */}
          {suggestions.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/5">
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
                {t("suggested_improvements")}
              </p>
              <div className="space-y-1.5">
                {suggestions.map((item) => (
                  <motion.div
                    key={item.key}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2 text-sm"
                  >
                    <AlertCircle className="size-3.5 text-amber-500" />
                    <span className="text-zinc-400">
                      {t(`add_${item.key}`)}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* All complete message */}
          {suggestions.length === 0 && score >= SCORE_GREAT && (
            <div className="flex items-center gap-2 pt-2 border-t border-white/5">
              <CheckCircle2 className="size-4 text-emerald-500" />
              <span className="text-sm text-emerald-400">
                {t("all_essentials_complete")}
              </span>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
