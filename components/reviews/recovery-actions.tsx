"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Reply, Clock, Users, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface RecoveryAction {
  id: string;
  type: "urgent" | "high-impact" | "growth";
  title: string;
  description: string;
  impact: number; // e.g., 0.1, 0.3, 0.2
  count?: number; // number of items (e.g., reviews to reply)
  topic?: string; // e.g., "Service Speed"
}

interface RecoveryActionsProps {
  actions: RecoveryAction[];
  onActionClick?: (action: RecoveryAction) => void;
}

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
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400 text-sm font-semibold">
                    +{action.impact.toFixed(1)} ⭐
                  </span>
                </div>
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
export function generateRecoveryActions(stats: {
  pendingCount: number;
  totalReviews: number;
  currentRating: number;
  topIssue?: { topic: string; count: number };
}): RecoveryAction[] {
  const actions: RecoveryAction[] = [];

  // HIGH RATING (4.5+): Only growth suggestions, no urgency
  if (stats.currentRating >= 4.5) {
    if (stats.pendingCount > 0) {
      actions.push({
        id: "reply-negative",
        type: "growth", // NOT urgent — just a suggestion
        title: `Reply to ${stats.pendingCount} Pending Review${stats.pendingCount > 1 ? "s" : ""}`,
        description: "Keep your response rate high",
        impact: 0.05,
        count: stats.pendingCount,
      });
    }

    actions.push({
      id: "get-reviews",
      type: "growth",
      title: "Get More 5-Star Reviews",
      description: "Maintain your excellent reputation",
      impact: 0.1,
      count: 10,
    });

    return actions;
  }

  // MEDIUM RATING (3.5-4.4): Show all actions but tone down urgency
  if (stats.currentRating >= 3.5) {
    // Reply to pending reviews (high-impact, not urgent)
    if (stats.pendingCount > 0) {
      actions.push({
        id: "reply-negative",
        type: "high-impact",
        title: "Reply to Pending Review" + (stats.pendingCount > 1 ? "s" : ""),
        description: `${stats.pendingCount} customer${stats.pendingCount > 1 ? "s" : ""} waiting for your response`,
        impact: 0.15,
        count: stats.pendingCount,
      });
    }

    // Fix top issue
    if (stats.topIssue) {
      actions.push({
        id: "fix-issue",
        type: "high-impact",
        title: `Improve "${stats.topIssue.topic}"`,
        description: `Mentioned in ${stats.topIssue.count} reviews`,
        impact: 0.25,
        topic: stats.topIssue.topic,
        count: stats.topIssue.count,
      });
    }

    // Growth: Get more reviews
    actions.push({
      id: "get-reviews",
      type: "growth",
      title: "Get More 5-Star Reviews",
      description: "Request reviews from happy customers",
      impact: 0.2,
      count: 10,
    });

    return actions;
  }

  // LOW RATING (<3.5): Full urgent recovery mode
  // Urgent: Reply to negative reviews
  if (stats.pendingCount > 0) {
    actions.push({
      id: "reply-negative",
      type: "urgent",
      title: "Reply to Negative Review" + (stats.pendingCount > 1 ? "s" : ""),
      description: `${stats.pendingCount} unhappy customer${stats.pendingCount > 1 ? "s" : ""} waiting for your response`,
      impact: 0.1,
      count: stats.pendingCount,
    });
  }

  // High Impact: Fix top issue
  if (stats.topIssue) {
    actions.push({
      id: "fix-issue",
      type: "high-impact",
      title: `Fix "${stats.topIssue.topic}" Issue`,
      description: `Mentioned negatively in ${stats.topIssue.count} reviews`,
      impact: 0.3,
      topic: stats.topIssue.topic,
      count: stats.topIssue.count,
    });
  }

  // Growth: Get more reviews
  const targetReviews = 10;
  actions.push({
    id: "get-reviews",
    type: "growth",
    title: `Get ${targetReviews} More 5-Star Reviews`,
    description: "Request reviews from happy customers",
    impact: 0.2,
    count: targetReviews,
  });

  // If we have less than 2 actions, add alternative suggestions
  if (actions.length < 2) {
    // Add "Improve Response Time" if no urgent actions
    if (stats.pendingCount === 0) {
      actions.unshift({
        id: "maintain-replies",
        type: "high-impact",
        title: "Keep Up Fast Responses",
        description: "Respond to all new reviews within 24 hours",
        impact: 0.15,
      });
    }
  }

  return actions;
}
