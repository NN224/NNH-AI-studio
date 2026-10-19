"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Reply, Clock, Users, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { fiveStarReviewsNeeded } from "@/lib/reviews/rating-math";

export interface RecoveryAction {
  id: string;
  type: "urgent" | "high-impact" | "growth";
  title: string;
  description: string;
  impact?: number;
  count?: number; // number of items (e.g., reviews to reply)
  topic?: string; // e.g., "Service Speed"
  reviewsNeeded?: number;
  targetRating?: number;
}

interface RecoveryActionsProps {
  actions: RecoveryAction[];
  onActionClick?: (action: RecoveryAction) => void;
}

type RecoveryTranslations = ReturnType<typeof useTranslations>;

const actionConfig = {
  urgent: {
    icon: Reply,
    gradient: "from-red-500/10 to-zinc-900",
    border: "border-red-500/30 hover:border-red-500/50",
    badge: "bg-red-500 text-white",
    badgeKey: "badge_urgent",
    buttonClass: "bg-red-500 hover:bg-red-600 text-white",
    iconBg: "bg-red-500/20",
    iconColor: "text-red-400",
  },
  "high-impact": {
    icon: Clock,
    gradient: "from-amber-500/10 to-zinc-900",
    border: "border-amber-500/30 hover:border-amber-500/50",
    badge: "bg-amber-500/20 text-amber-400",
    badgeKey: "badge_high_impact",
    buttonClass: "bg-amber-500 hover:bg-amber-600 text-white",
    iconBg: "bg-amber-500/20",
    iconColor: "text-amber-400",
  },
  growth: {
    icon: Users,
    gradient: "from-zinc-800/50 to-zinc-900",
    border: "hover:border-orange-400",
    badge: "bg-zinc-700 text-zinc-300",
    badgeKey: "badge_growth",
    buttonClass: "bg-zinc-700 hover:bg-zinc-600 text-white",
    iconBg: "bg-emerald-500/20",
    iconColor: "text-emerald-400",
  },
};

export function RecoveryActions({
  actions,
  onActionClick,
}: RecoveryActionsProps): React.JSX.Element {
  const t = useTranslations("recovery");
  if (actions.length === 0) {
    return (
      <div className="mb-3 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-center">
        <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center mx-auto mb-3">
          <TrendingUp className="w-6 h-6 text-emerald-400" />
        </div>
        <h3 className="text-white font-semibold mb-1">{t("all_caught_up")}</h3>
        <p className="text-zinc-400 text-sm">{t("no_actions_needed")}</p>
      </div>
    );
  }

  return (
    <div className="mb-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-white font-semibold text-sm">
          {t("recovery_actions")}
        </h3>
        <span className="text-zinc-500 text-xs">
          {t("complete_to_improve")}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {actions.map((action) => {
          const config = actionConfig[action.type];
          const Icon = config.icon;

          return (
            <div
              key={action.id}
              className={cn(
                "bg-gradient-to-br rounded-xl p-3 relative overflow-hidden group cursor-pointer transition-all",
                config.gradient,
                config.border,
                "border",
              )}
              onClick={() => onActionClick?.(action)}
            >
              {/* Badge */}
              <div className="absolute top-3 right-3">
                <span
                  className={cn(
                    "px-2 py-0.5 text-[10px] font-bold rounded-full",
                    config.badge,
                    action.type === "urgent" && "animate-pulse",
                  )}
                >
                  {t(config.badgeKey)}
                </span>
              </div>

              {/* Icon */}
              <div
                className={cn(
                  "w-10 h-10 rounded-lg flex items-center justify-center mb-2",
                  config.iconBg,
                )}
              >
                <Icon className={cn("w-5 h-5", config.iconColor)} />
              </div>

              {/* Content */}
              <h4 className="text-white font-medium text-sm mb-1 pr-16">
                {action.title}
              </h4>
              <p className="text-zinc-400 text-[11px] mb-2">
                {action.description}
              </p>

              {/* Footer */}
              <div className="flex items-center justify-between">
                {action.reviewsNeeded !== undefined &&
                action.targetRating !== undefined ? (
                  <div className="flex items-center gap-1">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400 text-xs font-semibold">
                      {action.reviewsNeeded} ⭐ →{" "}
                      {action.targetRating.toFixed(1)}
                    </span>
                  </div>
                ) : (
                  <div />
                )}
                <Button
                  size="sm"
                  className={cn("text-xs font-medium", config.buttonClass)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onActionClick?.(action);
                  }}
                >
                  {action.id === "reply-negative"
                    ? t("btn_reply_now")
                    : action.id === "fix-issue"
                      ? t("btn_view_plan")
                      : action.id === "get-reviews"
                        ? t("btn_get_link")
                        : action.id === "maintain-replies"
                          ? t("btn_view_tips")
                          : t("btn_view")}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Helper function to generate recovery actions based on stats
export function generateRecoveryActions(
  stats: {
    pendingCount: number;
    totalReviews: number;
    currentRating: number;
    topIssue?: { topic: string; count: number };
  },
  t: RecoveryTranslations,
): RecoveryAction[] {
  const actions: RecoveryAction[] = [];

  const targetRating =
    stats.currentRating < 4.8
      ? Math.min(
          4.8,
          (Math.floor(Math.round(stats.currentRating * 100) / 10) + 1) / 10,
        )
      : null;
  const reviewsNeeded =
    targetRating !== null
      ? fiveStarReviewsNeeded(
          stats.currentRating,
          stats.totalReviews,
          targetRating,
        )
      : null;

  // HIGH RATING (4.5+): Only growth suggestions, no urgency
  if (stats.currentRating >= 4.5) {
    if (stats.pendingCount > 0) {
      actions.push({
        id: "reply-negative",
        type: "growth", // NOT urgent — just a suggestion
        title: t("reply_pending_counted_title", { count: stats.pendingCount }),
        description: t("keep_response_rate_high"),
        count: stats.pendingCount,
      });
    }

    if (reviewsNeeded !== null && targetRating !== null) {
      actions.push({
        id: "get-reviews",
        type: "growth",
        title: t("get_target_more_five_star_reviews", { count: reviewsNeeded }),
        description: t("maintain_excellent_reputation"),
        count: reviewsNeeded,
        reviewsNeeded,
        targetRating,
      });
    } else {
      actions.push({
        id: "get-reviews",
        type: "growth",
        title: t("get_more_five_star_reviews"),
        description: t("maintain_excellent_reputation"),
      });
    }

    return actions;
  }

  // MEDIUM RATING (3.5-4.4): Show all actions but tone down urgency
  if (stats.currentRating >= 3.5) {
    // Reply to pending reviews (high-impact, not urgent)
    if (stats.pendingCount > 0) {
      actions.push({
        id: "reply-negative",
        type: "high-impact",
        title: t("reply_pending_title", { count: stats.pendingCount }),
        description: t("customers_waiting_for_response", {
          count: stats.pendingCount,
        }),
        count: stats.pendingCount,
      });
    }

    // Fix top issue
    if (stats.topIssue) {
      actions.push({
        id: "fix-issue",
        type: "high-impact",
        title: t("improve_topic", { topic: stats.topIssue.topic }),
        description: t("mentioned_in_reviews", {
          count: stats.topIssue.count,
        }),
        topic: stats.topIssue.topic,
        count: stats.topIssue.count,
      });
    }

    // Growth: Get more reviews
    if (reviewsNeeded !== null && targetRating !== null) {
      actions.push({
        id: "get-reviews",
        type: "growth",
        title: t("get_target_more_five_star_reviews", { count: reviewsNeeded }),
        description: t("request_reviews_from_happy_customers"),
        count: reviewsNeeded,
        reviewsNeeded,
        targetRating,
      });
    } else {
      actions.push({
        id: "get-reviews",
        type: "growth",
        title: t("get_more_five_star_reviews"),
        description: t("request_reviews_from_happy_customers"),
      });
    }

    return actions;
  }

  // LOW RATING (<3.5): Full urgent recovery mode
  // Urgent: Reply to negative reviews
  if (stats.pendingCount > 0) {
    actions.push({
      id: "reply-negative",
      type: "urgent",
      title: t("reply_negative_title", { count: stats.pendingCount }),
      description: t("unhappy_customers_waiting_for_response", {
        count: stats.pendingCount,
      }),
      count: stats.pendingCount,
    });
  }

  // High Impact: Fix top issue
  if (stats.topIssue) {
    actions.push({
      id: "fix-issue",
      type: "high-impact",
      title: t("fix_topic_issue", { topic: stats.topIssue.topic }),
      description: t("mentioned_negatively_in_reviews", {
        count: stats.topIssue.count,
      }),
      topic: stats.topIssue.topic,
      count: stats.topIssue.count,
    });
  }

  // Growth: Get more reviews
  if (reviewsNeeded !== null && targetRating !== null) {
    actions.push({
      id: "get-reviews",
      type: "growth",
      title: t("get_target_more_five_star_reviews", { count: reviewsNeeded }),
      description: t("request_reviews_from_happy_customers"),
      count: reviewsNeeded,
      reviewsNeeded,
      targetRating,
    });
  } else {
    actions.push({
      id: "get-reviews",
      type: "growth",
      title: t("get_more_five_star_reviews"),
      description: t("request_reviews_from_happy_customers"),
    });
  }

  // If we have less than 2 actions, add alternative suggestions
  if (actions.length < 2) {
    // Add "Improve Response Time" if no urgent actions
    if (stats.pendingCount === 0) {
      actions.unshift({
        id: "maintain-replies",
        type: "high-impact",
        title: t("keep_up_fast_responses"),
        description: t("respond_to_new_reviews_within_24_hours"),
      });
    }
  }

  return actions;
}
