"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { X, Clock, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface PendingAction {
  id: string;
  type: "review_reply" | "post_creation" | "profile_update";
  title: string;
  description: string;
  createdAt: Date;
  priority: "low" | "medium" | "high";
}

interface PendingApprovalsBannerProps {
  locationId: string;
  type: "reviews" | "posts";
  className?: string;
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
  className,
}: PendingApprovalsBannerProps) {
  const t = useTranslations("agent");
  const [isDismissed, setIsDismissed] = useState(false);
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch pending actions
  useEffect(() => {
    async function fetchPendingActions() {
      try {
        const response = await fetch(
          `/api/agent/pending-actions?locationId=${locationId}&type=${type}`,
        );
        if (!response.ok) throw new Error("Failed to fetch");

        const data = await response.json();
        setPendingActions(data.actions || []);
      } catch (error) {
        console.error("Failed to fetch pending actions:", error);
        setPendingActions([]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchPendingActions();
  }, [locationId, type]);

  // Don't show if dismissed or no actions
  if (isDismissed || (!isLoading && pendingActions.length === 0)) {
    return null;
  }

  // Show loading state
  if (isLoading) {
    return (
      <div
        className={cn(
          "bg-zinc-900/50 border border-white/10 rounded-xl p-4",
          className,
        )}
      >
        <div className="flex items-center gap-3">
          <Clock className="h-5 w-5 animate-spin text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            Checking for pending actions...
          </span>
        </div>
      </div>
    );
  }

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

  return (
    <div
      className={cn(
        "bg-gradient-to-r from-primary/10 via-purple-500/10 to-blue-500/10 border border-primary/20 rounded-xl p-4",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Clock className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                {pendingActions.length} Pending{" "}
                {type === "reviews" ? "Reply" : "Post"}
                {pendingActions.length > 1 ? "s" : ""} Awaiting Approval
              </h3>
              <p className="text-xs text-muted-foreground">
                AI has prepared{" "}
                {type === "reviews" ? "review replies" : "post drafts"} for your
                review
                {highPriorityCount > 0 && (
                  <span className="text-red-400 font-medium ml-1">
                    ({highPriorityCount} urgent)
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
                    {action.priority}
                  </Badge>
                </div>
              </div>
            ))}

            {pendingActions.length > 3 && (
              <p className="text-xs text-muted-foreground text-center py-2">
                +{pendingActions.length - 3} more pending actions
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 mt-4">
            <Button size="sm" className="bg-primary hover:bg-primary/90">
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Review All
            </Button>
            <Button size="sm" variant="outline">
              View Details
            </Button>
          </div>
        </div>

        {/* Dismiss Button */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => setIsDismissed(true)}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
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
  locationId: string;
  type: "reviews" | "posts";
  count: number;
  className?: string;
}) {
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
        {count} pending approval{count > 1 ? "s" : ""}
      </span>
    </Link>
  );
}
