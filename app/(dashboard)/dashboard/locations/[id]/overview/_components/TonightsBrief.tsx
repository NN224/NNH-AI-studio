"use client";

/**
 * Tonight's Brief Component
 *
 * Shows contextual insights instead of duplicate suggested posts.
 * Designed to give business owners a quick snapshot of:
 * - Recent performance
 * - AI observations
 * - Actionable tips
 */

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Lightbulb,
  BarChart3,
  MessageSquare,
  Star,
  Eye,
} from "lucide-react";
import { CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

// ============================================================================
// Types
// ============================================================================

interface QuickStats {
  newReviews24h: number;
  pendingReplies: number;
  averageRating24h: number | null;
  urgentReviews: number;
}

interface TonightsBriefProps {
  /** Quick stats from last 24 hours */
  stats: QuickStats;
  /** Number of pending review drafts */
  pendingDrafts: number;
  /** Number of pending suggested posts */
  pendingPosts: number;
  /** Business type for contextual tips */
  businessType?: "medical" | "restaurant" | "retail" | "services" | "other";
  /** Location name for personalization */
  locationName: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get trend indicator based on value comparison (reserved for future use)
 */
function _getTrendIndicator(current: number, threshold: number = 0) {
  if (current > threshold) {
    return { icon: TrendingUp, color: "text-green-500", label: "up" };
  }
  if (current < threshold) {
    return { icon: TrendingDown, color: "text-red-500", label: "down" };
  }
  return { icon: Minus, color: "text-zinc-500", label: "neutral" };
}

/**
 * Generate contextual tip based on business data
 */
function generateTip(
  stats: QuickStats,
  pendingDrafts: number,
  businessType?: string,
): { key: string; emoji: string } {
  // Priority 1: Urgent reviews need attention
  if (stats.urgentReviews > 0) {
    return { key: "tip_urgent_reviews", emoji: "🚨" };
  }

  // Priority 2: Pending replies piling up
  if (stats.pendingReplies > 5) {
    return { key: "tip_pending_replies", emoji: "📬" };
  }

  // Priority 3: Business type specific tips
  if (businessType === "restaurant") {
    return { key: "tip_restaurant", emoji: "🍽️" };
  }
  if (businessType === "medical") {
    return { key: "tip_medical", emoji: "🏥" };
  }
  if (businessType === "retail") {
    return { key: "tip_retail", emoji: "🛍️" };
  }

  // Default: General positive tip
  if (stats.averageRating24h && stats.averageRating24h >= 4.5) {
    return { key: "tip_great_rating", emoji: "⭐" };
  }

  return { key: "tip_default", emoji: "💡" };
}

// ============================================================================
// Component
// ============================================================================

export function TonightsBrief({
  stats,
  pendingDrafts,
  pendingPosts,
  businessType,
  locationName,
}: TonightsBriefProps) {
  const t = useTranslations("tonights_brief");

  // Generate insights
  const insights = useMemo(() => {
    const items: Array<{
      icon: React.ElementType;
      label: string;
      value: string | number;
      color: string;
      highlight?: boolean;
    }> = [];

    // New reviews insight
    if (stats.newReviews24h > 0) {
      items.push({
        icon: MessageSquare,
        label: t("new_reviews"),
        value: stats.newReviews24h,
        color: "text-blue-400",
        highlight: stats.newReviews24h >= 3,
      });
    }

    // Average rating insight
    if (stats.averageRating24h !== null) {
      const rating = stats.averageRating24h.toFixed(1);
      items.push({
        icon: Star,
        label: t("avg_rating_today"),
        value: `${rating} ⭐`,
        color:
          stats.averageRating24h >= 4
            ? "text-green-400"
            : stats.averageRating24h >= 3
              ? "text-yellow-400"
              : "text-red-400",
        highlight: stats.averageRating24h >= 4.5,
      });
    }

    // Urgent reviews insight
    if (stats.urgentReviews > 0) {
      items.push({
        icon: TrendingDown,
        label: t("needs_attention"),
        value: stats.urgentReviews,
        color: "text-red-400",
        highlight: true,
      });
    }

    // Pending work insight
    const totalPending = pendingDrafts + pendingPosts;
    if (totalPending > 0) {
      items.push({
        icon: Eye,
        label: t("ready_to_review"),
        value: totalPending,
        color: "text-orange-400",
      });
    }

    return items;
  }, [stats, pendingDrafts, pendingPosts, t]);

  // Generate contextual tip
  const tip = useMemo(
    () => generateTip(stats, pendingDrafts, businessType),
    [stats, pendingDrafts, businessType],
  );

  // Get time-based greeting
  const timeOfDay = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "morning";
    if (hour < 18) return "afternoon";
    return "evening";
  }, []);

  // If no insights, show minimal state
  if (insights.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        <div className="border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl shadow-xl p-4 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none" />
          <div className="relative z-10">
            <p className="text-sm text-zinc-400">{t("no_activity_yet")}</p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="h-full"
    >
      <div className="h-full border border-indigo-500/20 bg-zinc-950/40 backdrop-blur-xl rounded-2xl shadow-xl p-6 relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-violet-500/5 pointer-events-none group-hover:from-indigo-500/10 transition-colors duration-500" />
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-white">
                <div className="size-8 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                  <BarChart3 className="size-4 text-indigo-400" />
                </div>
                <span>{t(`brief_${timeOfDay}`)}</span>
              </CardTitle>
              <p className="text-xs text-indigo-300/70">{locationName}</p>
            </div>
            <Badge
              variant="outline"
              className="text-xs border-indigo-500/30 text-indigo-300 bg-indigo-500/5"
            >
              {t("last_24h")}
            </Badge>
          </div>

          {/* Insights Grid */}
          <div className="grid grid-cols-2 gap-3">
            {insights.map((insight, idx) => (
              <motion.div
                key={insight.label}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.1 }}
                className={cn(
                  "p-3 rounded-xl bg-zinc-900/50 border backdrop-blur-md transition-all duration-300",
                  insight.highlight
                    ? "border-indigo-500/30 shadow-lg shadow-indigo-500/10 bg-indigo-500/5"
                    : "border-white/5",
                )}
              >
                <div className="flex items-center gap-2 mb-1">
                  <insight.icon className={cn("size-4", insight.color)} />
                  <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                    {insight.label}
                  </span>
                </div>
                <p
                  className={cn(
                    "text-lg font-bold",
                    insight.highlight ? "text-white" : "text-zinc-300",
                  )}
                >
                  {insight.value}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Contextual Tip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="p-4 rounded-xl bg-gradient-to-r from-indigo-500/10 to-violet-500/10 border border-indigo-500/20 shadow-inner"
          >
            <div className="flex items-start gap-3 relative z-10">
              <span className="text-xl leading-none">{tip.emoji}</span>
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-indigo-300 flex items-center gap-1.5 mb-1">
                  <Lightbulb className="size-3" />
                  {t("insight")}
                </p>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {t(tip.key)}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
