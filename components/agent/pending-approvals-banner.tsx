"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { X, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Link from "next/link";

export interface PendingAction {
  readonly id: string;
  readonly type: "review_reply" | "post_creation" | "profile_update";
  readonly title: string;
  readonly description: string;
  readonly createdAt: Date;
  readonly priority: "low" | "medium" | "high";
}

interface PendingApprovalsBannerProps {
  readonly locationId: string;
  readonly type: "reviews" | "posts";
  readonly pendingActions: readonly PendingAction[];
  readonly className?: string;
}

/**
 * Pending Approvals Banner
 *
 * Shows pending AI-generated actions that need approval
 * Displayed at the top of Reviews and Posts pages
 */
export function PendingApprovalsBanner({
  locationId,
  type,
  pendingActions,
  className,
}: PendingApprovalsBannerProps) {
  const t = useTranslations("agent");
  const [isDismissed, setIsDismissed] = useState(false);

  const highPriorityCount = pendingActions.filter(
    (a) => a.priority === "high",
  ).length;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "border-red-500/50 bg-red-500/10";
      case "medium":
        return "border-amber-500/50 bg-amber-500/10";
      default:
        return "border-blue-500/50 bg-blue-500/10";
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "high":
        return <AlertCircle className="h-4 w-4 text-red-400" />;
      case "medium":
        return <Clock className="h-4 w-4 text-amber-400" />;
      default:
        return <CheckCircle2 className="h-4 w-4 text-blue-400" />;
    }
  };

  const typeLabels = useMemo(
    () => ({
      singular:
        type === "reviews"
          ? t("pending_reply_singular")
          : t("pending_post_singular"),
      plural:
        type === "reviews"
          ? t("pending_reply_plural")
          : t("pending_post_plural"),
      item:
        type === "reviews"
          ? t("pending_reviews_item")
          : t("pending_posts_item"),
    }),
    [t, type],
  );

  const priorityLabels = useMemo(
    () => ({
      high: t("priority_high"),
      medium: t("priority_medium"),
      low: t("priority_low"),
    }),
    [t],
  );

  // Don't show if dismissed or no actions
  if (isDismissed || pendingActions.length === 0) {
    return null;
  }

  const reviewHref =
    type === "reviews"
      ? `/dashboard/locations/${locationId}/reviews?showPending=true`
      : `/dashboard/locations/${locationId}/posts?showPending=true`;
  const detailsHref =
    type === "reviews"
      ? `/dashboard/locations/${locationId}/reviews`
      : `/dashboard/locations/${locationId}/posts`;

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "bg-zinc-950/40 backdrop-blur-xl border border-brand/20 rounded-2xl p-5 shadow-2xl relative overflow-hidden",
        className,
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-brand/10 via-purple-500/5 to-transparent pointer-events-none" />
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Clock className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                {t("pending_actions_title", {
                  count: pendingActions.length,
                  item:
                    pendingActions.length === 1
                      ? typeLabels.singular
                      : typeLabels.plural,
                })}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t("pending_actions_desc", { item: typeLabels.item })}
                {highPriorityCount > 0 && (
                  <span className="text-red-400 font-medium ml-1">
                    {t("pending_actions_urgent", {
                      count: highPriorityCount,
                    })}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Action List */}
          <div className="space-y-2">
            {pendingActions.slice(0, 3).map((action) => (
              <div
                key={action.id}
                className={cn(
                  "flex items-center justify-between p-3 rounded-lg border transition-colors hover:bg-white/5",
                  getPriorityColor(action.priority),
                )}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {getPriorityIcon(action.priority)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {action.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {action.description}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0">
                    {priorityLabels[action.priority]}
                  </Badge>
                </div>
              </div>
            ))}

            {pendingActions.length > 3 && (
              <p className="text-xs text-muted-foreground text-center py-2">
                {t("pending_actions_more", {
                  count: pendingActions.length - 3,
                })}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 mt-5 relative z-10">
            <Button
              size="sm"
              className="bg-gradient-to-r from-brand to-orange-600 hover:from-brand/90 hover:to-orange-600/90 text-white shadow-lg shadow-brand/20 border-none px-6"
              asChild
            >
              <Link href={reviewHref}>
                <CheckCircle2 className="w-4 h-4 mr-2" />
                {t("review_all")}
              </Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link href={detailsHref}>{t("view_details")}</Link>
            </Button>
          </div>
        </div>

        {/* Dismiss Button */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 hover:bg-white/5 text-zinc-500 hover:text-white transition-colors relative z-10"
          onClick={() => setIsDismissed(true)}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </motion.div>
  );
}

/**
 * Compact Pending Approvals Badge
 *
 * Shows a small badge with count that can be clicked to expand
 */
export function PendingApprovalsCompact({
  locationId,
  type,
  count,
  className,
}: {
  readonly locationId: string;
  readonly type: "reviews" | "posts";
  readonly count: number;
  readonly className?: string;
}) {
  const t = useTranslations("agent");
  if (count === 0) return null;

  return (
    <Link
      href={`/dashboard/locations/${locationId}/${type}?showPending=true`}
      className={cn(
        "inline-flex items-center gap-2 px-3 py-1.5 bg-primary/20 hover:bg-primary/30 border border-primary/30 rounded-full transition-colors",
        className,
      )}
    >
      <Clock className="w-3.5 h-3.5 text-primary" />
      <span className="text-xs font-medium text-white">
        {t("pending_approval_label", { count })}
      </span>
    </Link>
  );
}
