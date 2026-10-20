"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertCircle, Clock, Star, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

interface PendingAction {
  type: "needs_reply" | "low_rating_unreplied";
  reviewId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  daysSinceReview: number;
  priority: "high" | "medium" | "low";
}

interface ActionListCardProps {
  actions: PendingAction[];
  totalPending: number;
  onActionClick?: (action: PendingAction) => void;
}

/**
 * Generative UI component for displaying pending actions
 * Shows a list of reviews that need replies with priority indicators
 */
export function ActionListCard({
  actions,
  totalPending,
  onActionClick,
}: ActionListCardProps): React.ReactElement {
  const t = useTranslations("agent");
  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case "high":
        return "text-red-400 border-red-400/40";
      case "medium":
        return "text-amber-400 border-amber-400/40";
      default:
        return "text-blue-400 border-blue-400/40";
    }
  };

  const getPriorityIcon = (priority: string): typeof AlertCircle => {
    if (priority === "high") return AlertCircle;
    return MessageSquare;
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="p-4 border border-brand/30 bg-zinc-950/40 backdrop-blur-xl rounded-xl shadow-xl transition-all duration-500"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-brand/20 flex items-center justify-center">
            <MessageSquare className="size-4 text-brand" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white">
              {t("pending_actions")}
            </h4>
            <p className="text-xs text-gray-400">
              {t("reviews_need_attention", { count: totalPending })}
            </p>
          </div>
        </div>
      </div>

      {/* Actions List */}
      <ScrollArea className="max-h-[300px]">
        <div className="space-y-2">
          {actions.slice(0, 5).map((action) => {
            const PriorityIcon = getPriorityIcon(action.priority);
            return (
              <button
                key={action.reviewId}
                onClick={() => onActionClick?.(action)}
                className={cn(
                  "w-full p-3 rounded-lg border transition-all text-left",
                  "bg-zinc-900/50 border-white/10",
                  "hover:bg-zinc-800/50 hover:border-brand/30",
                  "focus:outline-none focus:ring-2 focus:ring-brand/50",
                )}
              >
                <div className="flex items-start gap-3">
                  {/* Priority Indicator */}
                  <div
                    className={cn("mt-0.5", getPriorityColor(action.priority))}
                  >
                    <PriorityIcon className="size-4" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-white truncate">
                        {action.reviewerName || t("anonymous_reviewer")}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "size-3",
                              i < action.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-gray-600",
                            )}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 line-clamp-2 mb-1">
                      {action.comment || t("no_comment")}
                    </p>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] px-1.5 py-0",
                          getPriorityColor(action.priority),
                        )}
                      >
                        {t(`priority_${action.priority}`)}
                      </Badge>
                      <span className="text-[10px] text-gray-500 flex items-center gap-1">
                        <Clock className="size-3" />
                        {t("days_ago", { count: action.daysSinceReview })}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </ScrollArea>

      {/* Footer */}
      {totalPending > 5 && (
        <div className="mt-3 pt-3 border-t border-white/5">
          <p className="text-xs text-gray-400 text-center">
            {t("more_reviews_waiting", { count: totalPending - 5 })}
          </p>
        </div>
      )}
    </motion.div>
  );
}
