// app/(dashboard)/dashboard/locations/[id]/agent/agent-client.tsx
// Autonomous Agent Dashboard - Client Component (Enhanced Version)
// Interactive UI for managing agent actions with Edit, Filter, Search, and Real-time Refresh

"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  Sparkles,
  TrendingUp,
  XCircle,
  Zap,
  PlayCircle,
  PauseCircle,
  Activity,
  FileText,
  AlertTriangle,
  Star,
  Bot,
  Pencil,
  Eye,
  Search,
  Filter,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useServerAction } from "@/hooks/use-server-action";
import { approveAgentAction, rejectAgentAction } from "@/app/actions/agent";
import { generateAIResponse } from "@/app/actions/ai-reply";
import type {
  AgentDashboardStats,
  AgentActionData,
  AgentDashboardData,
} from "@/app/data/agent";

// ============================================================================
// Types
// ============================================================================

interface AgentClientProps {
  locationId: string;
  locationName: string;
  autonomousEnabled: boolean;
  autonomousSettings: {
    autoReplyPositive: boolean;
    autoReplyNegative: boolean;
    monitorRatings: boolean;
    createTickets: boolean;
    notifyOnAnomaly: boolean;
    maxActionsPerDay: number;
    requireApprovalFor: string[];
  } | null;
  stats: AgentDashboardStats;
  pendingActions: AgentActionData[];
  history: AgentActionData[];
}

// ============================================================================
// Helper Functions
// ============================================================================

function getActionTypeLabel(actionType: string): string {
  const labels: Record<string, string> = {
    reply_to_review: "Reply to Review",
    create_post: "Create Post",
    update_hours: "Update Hours",
    create_ticket: "Create Ticket",
    send_alert: "Send Alert",
    analyze_reviews: "Analyze Reviews",
  };
  return labels[actionType] || actionType;
}

function getActionTypeIcon(actionType: string) {
  const icons: Record<string, typeof MessageSquare> = {
    reply_to_review: MessageSquare,
    create_post: FileText,
    update_hours: Clock,
    create_ticket: AlertCircle,
    send_alert: AlertTriangle,
    analyze_reviews: TrendingUp,
  };
  return icons[actionType] || Bot;
}

function getStatusBadge(status: string) {
  const variants: Record<string, { label: string; className: string }> = {
    pending_approval: {
      label: "Pending Approval",
      className: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    },
    approved: {
      label: "Approved",
      className: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    },
    rejected: {
      label: "Rejected",
      className: "bg-red-500/10 text-red-400 border-red-500/20",
    },
    executed: {
      label: "Executed",
      className: "bg-green-500/10 text-green-400 border-green-500/20",
    },
    failed: {
      label: "Failed",
      className: "bg-red-500/10 text-red-400 border-red-500/20",
    },
  };
  return (
    variants[status] || {
      label: status,
      className: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    }
  );
}

function getPriorityBadge(priority: string) {
  const variants: Record<string, { label: string; className: string }> = {
    urgent: {
      label: "Urgent",
      className: "bg-red-500/10 text-red-400 border-red-500/20",
    },
    high: {
      label: "High",
      className: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    },
    medium: {
      label: "Medium",
      className: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    },
    low: {
      label: "Low",
      className: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    },
  };
  return (
    variants[priority] || {
      label: priority,
      className: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    }
  );
}

/**
 * Format and display alert action data in a user-friendly way
 */
function ActionAlertData({
  actionData,
}: {
  actionData: Record<string, unknown>;
}) {
  const alertType = actionData.alertType as string;

  // Handle low_rating_period alert
  if (alertType === "low_rating_period") {
    const averageRating = actionData.averageRating as string;
    const reviewCount = actionData.reviewCount as number;
    const threshold = actionData.threshold as number;

    return (
      <div className="space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">Rating Summary:</span>
        </div>
        <div className="grid grid-cols-2 gap-3 pl-4">
          <div>
            <span className="text-muted-foreground">Average Rating:</span>
            <span className="ml-2 font-semibold text-foreground">
              {averageRating} ⭐
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Reviews:</span>
            <span className="ml-2 font-semibold text-foreground">
              {reviewCount}
            </span>
          </div>
          <div className="col-span-2">
            <span className="text-muted-foreground">Healthy Threshold:</span>
            <span className="ml-2 font-semibold text-foreground">
              {threshold} ⭐
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Handle rating_drop alert
  if (alertType === "rating_drop") {
    const currentRating = actionData.currentRating as string;
    const previousRating = actionData.previousRating as string;
    const change = actionData.change as string;
    const reviewCount = actionData.reviewCount as number;

    return (
      <div className="space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">Rating Change:</span>
        </div>
        <div className="grid grid-cols-2 gap-3 pl-4">
          <div>
            <span className="text-muted-foreground">Previous:</span>
            <span className="ml-2 font-semibold text-foreground">
              {previousRating} ⭐
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Current:</span>
            <span className="ml-2 font-semibold text-red-400">
              {currentRating} ⭐
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Change:</span>
            <span className="ml-2 font-semibold text-red-400">
              -{Math.abs(parseFloat(change))} ⭐
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Reviews:</span>
            <span className="ml-2 font-semibold text-foreground">
              {reviewCount}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Fallback: show formatted JSON for unknown alert types
  return (
    <pre className="text-xs text-muted-foreground whitespace-pre-wrap max-h-[200px] overflow-auto">
      {JSON.stringify(actionData, null, 2)}
    </pre>
  );
}

// ============================================================================
// Action Details Dialog Component
// ============================================================================

interface ActionDetailsDialogProps {
  action: AgentActionData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ActionDetailsDialog({
  action,
  open,
  onOpenChange,
}: ActionDetailsDialogProps) {
  const ActionIcon = getActionTypeIcon(action.actionType);
  const statusBadge = getStatusBadge(action.status);
  const priorityBadge = getPriorityBadge(action.priority);

  const reviewData =
    action.actionType === "reply_to_review"
      ? (action.actionData as {
          reviewId?: string;
          reviewerName?: string;
          starRating?: number;
          originalComment?: string;
          suggestedReply?: string;
        })
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ActionIcon className="h-5 w-5" />
            {getActionTypeLabel(action.actionType)} - Details
          </DialogTitle>
          <DialogDescription>{action.reasoning}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Status & Priority */}
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={cn("text-xs", statusBadge.className)}
            >
              {statusBadge.label}
            </Badge>
            <Badge
              variant="outline"
              className={cn("text-xs", priorityBadge.className)}
            >
              {priorityBadge.label}
            </Badge>
            <span className="text-xs text-muted-foreground ml-auto">
              {Math.round(action.confidenceScore * 100)}% confidence
            </span>
          </div>

          {/* Review Details (if reply_to_review) */}
          {reviewData && (
            <div className="space-y-4 p-4 rounded-lg bg-muted/50 border">
              <div>
                <h4 className="text-sm font-semibold mb-2">
                  Review Information
                </h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      {reviewData.reviewerName || "Anonymous"}
                    </span>
                    {reviewData.starRating && (
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "h-4 w-4",
                              i < (reviewData.starRating || 0)
                                ? "fill-amber-400 text-amber-400"
                                : "text-gray-400",
                            )}
                          />
                        ))}
                        <span className="text-xs text-muted-foreground ml-1">
                          ({reviewData.starRating} stars)
                        </span>
                      </div>
                    )}
                  </div>
                  {reviewData.originalComment && (
                    <div className="text-sm">
                      <p className="font-medium mb-1 text-muted-foreground">
                        Original Review:
                      </p>
                      <p className="text-foreground bg-background p-3 rounded border whitespace-pre-wrap">
                        {reviewData.originalComment}
                      </p>
                    </div>
                  )}
                  {reviewData.suggestedReply && (
                    <div className="text-sm">
                      <p className="font-medium mb-1 text-muted-foreground">
                        AI Suggested Reply:
                      </p>
                      <p className="text-foreground bg-background p-3 rounded border whitespace-pre-wrap">
                        {reviewData.suggestedReply}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Other Action Data */}
          {action.actionType !== "reply_to_review" && (
            <div className="p-4 rounded-lg bg-muted/50 border">
              <h4 className="text-sm font-semibold mb-2">Action Details</h4>
              {action.actionType === "send_alert" ? (
                <ActionAlertData actionData={action.actionData} />
              ) : (
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap overflow-auto">
                  {JSON.stringify(action.actionData, null, 2)}
                </pre>
              )}
            </div>
          )}

          {/* Metadata */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground mb-1">Created At</p>
              <p className="font-medium">
                {new Date(action.createdAt).toLocaleString()}
              </p>
            </div>
            {action.updatedAt && (
              <div>
                <p className="text-muted-foreground mb-1">Updated At</p>
                <p className="font-medium">
                  {new Date(action.updatedAt).toLocaleString()}
                </p>
              </div>
            )}
            {action.decidedAt && (
              <div>
                <p className="text-muted-foreground mb-1">Decided At</p>
                <p className="font-medium">
                  {new Date(action.decidedAt).toLocaleString()}
                </p>
              </div>
            )}
            {action.executedAt && (
              <div>
                <p className="text-muted-foreground mb-1">Executed At</p>
                <p className="font-medium">
                  {new Date(action.executedAt).toLocaleString()}
                </p>
              </div>
            )}
            {action.expiresAt && (
              <div>
                <p className="text-muted-foreground mb-1">Expires At</p>
                <p className="font-medium text-amber-400">
                  {new Date(action.expiresAt).toLocaleString()}
                </p>
              </div>
            )}
            {action.userDecision && (
              <div>
                <p className="text-muted-foreground mb-1">User Decision</p>
                <p className="font-medium capitalize">{action.userDecision}</p>
              </div>
            )}
          </div>

          {/* User Feedback */}
          {action.userFeedback && (
            <div className="p-4 rounded-lg bg-muted/50 border">
              <h4 className="text-sm font-semibold mb-2">User Feedback</h4>
              <p className="text-sm text-foreground whitespace-pre-wrap">
                {action.userFeedback}
              </p>
            </div>
          )}

          {/* Execution Result */}
          {action.executedAt && action.executionResult && (
            <div
              className={cn(
                "p-4 rounded-lg border",
                action.outcomeSuccess
                  ? "bg-green-500/10 border-green-500/20"
                  : "bg-red-500/10 border-red-500/20",
              )}
            >
              <div className="flex items-center gap-2 mb-2">
                {action.outcomeSuccess ? (
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-400" />
                )}
                <h4 className="text-sm font-semibold">
                  {action.outcomeSuccess
                    ? "Executed Successfully"
                    : "Execution Failed"}
                </h4>
              </div>
              {typeof action.executionResult === "object" && (
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap overflow-auto">
                  {JSON.stringify(action.executionResult, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Action Card Component (Enhanced with Edit Reply)
// ============================================================================

interface ActionCardProps {
  action: AgentActionData;
  onApprove: (
    actionId: string,
    modifications?: Record<string, unknown>,
  ) => void;
  onReject: (actionId: string, reason?: string) => void;
  isPending?: boolean;
  locationId?: string;
  locationName?: string;
  onUserInteraction?: (isInteracting: boolean) => void;
}

function ActionCard({
  action,
  onApprove,
  onReject,
  isPending = false,
  locationId,
  locationName,
  onUserInteraction,
}: ActionCardProps) {
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [showEditReply, setShowEditReply] = useState(false);
  const [editedReply, setEditedReply] = useState("");
  const [showDetails, setShowDetails] = useState(false);
  const [isRewriting, setIsRewriting] = useState(false);

  const ActionIcon = getActionTypeIcon(action.actionType);
  const statusBadge = getStatusBadge(action.status);
  const priorityBadge = getPriorityBadge(action.priority);

  // Extract review details if this is a reply_to_review action
  const reviewData =
    action.actionType === "reply_to_review"
      ? (action.actionData as {
          reviewId?: string;
          reviewerName?: string;
          starRating?: number;
          originalComment?: string;
          suggestedReply?: string;
        })
      : null;

  // Initialize edited reply when editing starts
  useEffect(() => {
    if (showEditReply && reviewData?.suggestedReply && !editedReply) {
      setEditedReply(reviewData.suggestedReply);
    }
  }, [showEditReply, reviewData?.suggestedReply, editedReply]);

  const handleReject = () => {
    if (showRejectForm && rejectReason.trim()) {
      onReject(action.id, rejectReason.trim());
      setShowRejectForm(false);
      setRejectReason("");
      onUserInteraction?.(false);
    } else if (!showRejectForm) {
      setShowRejectForm(true);
      onUserInteraction?.(true);
    }
  };

  const handleCancelReject = () => {
    setShowRejectForm(false);
    setRejectReason("");
    onUserInteraction?.(false);
  };

  const handleEditReply = () => {
    setShowEditReply(true);
    onUserInteraction?.(true);
  };

  const handleCancelEdit = () => {
    setShowEditReply(false);
    setEditedReply("");
    onUserInteraction?.(false);
  };

  const handleRewriteWithAI = async () => {
    if (!reviewData || !locationId || !locationName) return;

    setIsRewriting(true);
    onUserInteraction?.(true);
    try {
      const result = await generateAIResponse({
        locationId,
        reviewerName: reviewData.reviewerName || "Customer",
        comment: reviewData.originalComment || null,
        rating: reviewData.starRating || 5,
        businessName: locationName,
      });

      if (result.success && result.data?.reply) {
        setEditedReply(result.data.reply);
        setShowEditReply(true);
        toast.success("AI generated a new reply!");
      } else {
        toast.error("Failed to generate new reply");
      }
    } catch (error) {
      console.error("Error rewriting reply:", error);
      toast.error("Failed to generate new reply");
    } finally {
      setIsRewriting(false);
    }
  };

  const handleApproveWithEdit = () => {
    if (
      reviewData &&
      editedReply.trim() &&
      editedReply !== reviewData.suggestedReply
    ) {
      // Approve with modified reply
      onApprove(action.id, {
        suggestedReply: editedReply.trim(),
      });
      setShowEditReply(false);
      setEditedReply("");
      onUserInteraction?.(false);
    } else {
      // Approve without modifications
      onApprove(action.id);
      setShowEditReply(false);
      onUserInteraction?.(false);
    }
  };

  const hasEdits =
    reviewData && editedReply.trim() !== reviewData.suggestedReply;

  return (
    <>
      <Card
        className={cn(
          "transition-all hover:shadow-lg",
          isPending && "border-amber-500/30",
        )}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 flex-1">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <ActionIcon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle className="text-base font-semibold mb-1">
                  {getActionTypeLabel(action.actionType)}
                </CardTitle>
                <CardDescription className="text-sm text-muted-foreground line-clamp-2">
                  {action.reasoning}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Badge
                variant="outline"
                className={cn("text-xs", statusBadge.className)}
              >
                {statusBadge.label}
              </Badge>
              <Badge
                variant="outline"
                className={cn("text-xs", priorityBadge.className)}
              >
                {priorityBadge.label}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Review Details (if reply_to_review) */}
          {reviewData && (
            <div className="space-y-3 p-3 rounded-lg bg-muted/50 border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">
                    {reviewData.reviewerName || "Anonymous"}
                  </span>
                  {reviewData.starRating && (
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={cn(
                            "h-3 w-3",
                            i < (reviewData.starRating || 0)
                              ? "fill-amber-400 text-amber-400"
                              : "text-gray-400",
                          )}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  {Math.round(action.confidenceScore * 100)}% confidence
                </span>
              </div>
              {reviewData.originalComment && (
                <div className="text-sm text-muted-foreground">
                  <p className="font-medium mb-1">Original Review:</p>
                  <p className="line-clamp-3">{reviewData.originalComment}</p>
                </div>
              )}
              {reviewData.suggestedReply && !showEditReply && (
                <div className="text-sm">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium">Suggested Reply:</p>
                    {isPending && action.status === "pending_approval" && (
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handleRewriteWithAI}
                          disabled={isRewriting}
                          className="h-7 px-2 text-xs"
                        >
                          {isRewriting ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : (
                            <Sparkles className="h-3 w-3 mr-1" />
                          )}
                          Rewrite
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handleEditReply}
                          className="h-7 px-2 text-xs"
                        >
                          <Pencil className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                      </div>
                    )}
                  </div>
                  <p className="text-foreground bg-background p-2 rounded border whitespace-pre-wrap">
                    {reviewData.suggestedReply}
                  </p>
                </div>
              )}
              {showEditReply && reviewData.suggestedReply && (
                <div className="text-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">Edit Reply:</p>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleCancelEdit}
                      className="h-7 px-2 text-xs"
                    >
                      Cancel
                    </Button>
                  </div>
                  <Textarea
                    value={editedReply}
                    onChange={(e) => setEditedReply(e.target.value)}
                    className="min-h-[120px] text-sm font-mono"
                    placeholder="Edit the reply text..."
                  />
                  {hasEdits && (
                    <div className="flex items-center gap-2 text-xs text-amber-400">
                      <AlertCircle className="h-3 w-3" />
                      <span>Reply has been modified</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Other Action Data */}
          {action.actionType !== "reply_to_review" && (
            <div className="p-3 rounded-lg bg-muted/50 border">
              {action.actionType === "send_alert" ? (
                <ActionAlertData actionData={action.actionData} />
              ) : (
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap max-h-[200px] overflow-auto">
                  {JSON.stringify(action.actionData, null, 2)}
                </pre>
              )}
            </div>
          )}

          {/* Metadata */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>{new Date(action.createdAt).toLocaleString()}</span>
            </div>
            {action.expiresAt && (
              <div className="flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                <span>
                  Expires: {new Date(action.expiresAt).toLocaleString()}
                </span>
              </div>
            )}
            {!isPending && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowDetails(true)}
                className="h-6 px-2 text-xs ml-auto"
              >
                <Eye className="h-3 w-3 mr-1" />
                View Details
              </Button>
            )}
          </div>

          {/* Action Buttons (only for pending actions) */}
          {isPending && action.status === "pending_approval" && (
            <div className="space-y-3 pt-2 border-t">
              {showRejectForm ? (
                <div className="space-y-2">
                  <Textarea
                    placeholder="Reason for rejection (optional)..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="min-h-[80px] text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={handleReject}
                      disabled={isRejecting}
                    >
                      {isRejecting ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Rejecting...
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3" />
                          Confirm Reject
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancelReject}
                      disabled={isRejecting}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : showEditReply ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={handleApproveWithEdit}
                      className="flex-1"
                      disabled={!editedReply.trim()}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      {hasEdits ? "Approve with Edit" : "Approve"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancelEdit}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      if (reviewData?.suggestedReply) {
                        handleEditReply();
                      } else {
                        onApprove(action.id);
                        onUserInteraction?.(false);
                      }
                    }}
                    className="flex-1"
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    {reviewData?.suggestedReply ? "Edit & Approve" : "Approve"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleReject}
                    className="flex-1"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setShowDetails(true);
                      onUserInteraction?.(true);
                    }}
                    className="px-3"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Execution Result (if executed) */}
          {action.executedAt && action.executionResult && (
            <div
              className={cn(
                "p-3 rounded-lg border",
                action.outcomeSuccess
                  ? "bg-green-500/10 border-green-500/20"
                  : "bg-red-500/10 border-red-500/20",
              )}
            >
              <div className="flex items-center gap-2 mb-2">
                {action.outcomeSuccess ? (
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-400" />
                )}
                <span className="text-sm font-medium">
                  {action.outcomeSuccess
                    ? "Executed Successfully"
                    : "Execution Failed"}
                </span>
              </div>
              {typeof action.executionResult === "object" &&
                action.executionResult !== null &&
                "message" in action.executionResult &&
                typeof action.executionResult.message === "string" && (
                  <p className="text-xs text-muted-foreground">
                    {action.executionResult.message}
                  </p>
                )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Details Dialog */}
      <ActionDetailsDialog
        action={action}
        open={showDetails}
        onOpenChange={(open) => {
          setShowDetails(open);
          if (!open) {
            onUserInteraction?.(false);
          }
        }}
      />
    </>
  );
}

// ============================================================================
// Main Client Component (Enhanced with Filters, Search, and Real-time Refresh)
// ============================================================================

export function AgentClient({
  locationId,
  locationName,
  autonomousEnabled,
  autonomousSettings,
  stats,
  pendingActions: initialPendingActions,
  history: initialHistory,
}: AgentClientProps) {
  const router = useRouter();
  const [pendingActions, setPendingActions] = useState(initialPendingActions);
  const [history, setHistory] = useState(initialHistory);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUserInteracting, setIsUserInteracting] = useState(false);

  // Filters & Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);

  // Server Actions for approve/reject
  const { execute: approveAction, isPending: isApproving } = useServerAction(
    approveAgentAction,
    {
      successMessage: "Action approved successfully!",
      showErrorToast: true,
      onSuccess: () => {
        router.refresh();
        // Update local state optimistically
        setTimeout(() => {
          refreshData();
        }, 500);
      },
    },
  );

  const { execute: rejectAction, isPending: isRejecting } = useServerAction(
    rejectAgentAction,
    {
      successMessage: "Action rejected successfully!",
      showErrorToast: true,
      onSuccess: () => {
        router.refresh();
        // Update local state optimistically
        setTimeout(() => {
          refreshData();
        }, 500);
      },
    },
  );

  // Refresh data function
  const refreshData = async () => {
    setIsRefreshing(true);
    try {
      router.refresh();
      // Wait a bit for the refresh to complete
      await new Promise((resolve) => setTimeout(resolve, 1000));
      // The Server Component will update the props on next render
    } catch (error) {
      console.error("Error refreshing data:", error);
      toast.error("Failed to refresh data");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Auto-refresh every 30 seconds (pause if user is interacting)
  useEffect(() => {
    if (isUserInteracting) return; // Don't refresh if user is interacting

    const interval = setInterval(() => {
      refreshData();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [isUserInteracting]);

  // Update local state when props change (from refresh)
  useEffect(() => {
    setPendingActions(initialPendingActions);
    setHistory(initialHistory);
  }, [initialPendingActions, initialHistory]);

  // Filtered & Searched Actions
  const filteredPendingActions = useMemo(() => {
    let filtered = [...pendingActions];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (action) =>
          action.reasoning.toLowerCase().includes(query) ||
          getActionTypeLabel(action.actionType).toLowerCase().includes(query) ||
          (action.actionType === "reply_to_review" &&
            (
              action.actionData as {
                reviewerName?: string;
                originalComment?: string;
              }
            )?.reviewerName
              ?.toLowerCase()
              .includes(query)) ||
          (action.actionType === "reply_to_review" &&
            (action.actionData as { originalComment?: string })?.originalComment
              ?.toLowerCase()
              .includes(query)),
      );
    }

    // Type filter
    if (typeFilter !== "all") {
      filtered = filtered.filter((action) => action.actionType === typeFilter);
    }

    // Priority filter
    if (priorityFilter !== "all") {
      filtered = filtered.filter(
        (action) => action.priority === priorityFilter,
      );
    }

    return filtered;
  }, [pendingActions, searchQuery, typeFilter, priorityFilter]);

  const filteredHistory = useMemo(() => {
    let filtered = [...history];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (action) =>
          action.reasoning.toLowerCase().includes(query) ||
          getActionTypeLabel(action.actionType).toLowerCase().includes(query) ||
          action.status.toLowerCase().includes(query) ||
          (action.actionType === "reply_to_review" &&
            (
              action.actionData as {
                reviewerName?: string;
                originalComment?: string;
              }
            )?.reviewerName
              ?.toLowerCase()
              .includes(query)),
      );
    }

    // Status filter (only for history)
    if (statusFilter !== "all") {
      filtered = filtered.filter((action) => action.status === statusFilter);
    }

    // Type filter
    if (typeFilter !== "all") {
      filtered = filtered.filter((action) => action.actionType === typeFilter);
    }

    // Priority filter
    if (priorityFilter !== "all") {
      filtered = filtered.filter(
        (action) => action.priority === priorityFilter,
      );
    }

    return filtered;
  }, [history, searchQuery, statusFilter, typeFilter, priorityFilter]);

  const handleApprove = (
    actionId: string,
    modifications?: Record<string, unknown>,
  ) => {
    approveAction({ actionId, modifications });
  };

  const handleReject = (actionId: string, reason?: string) => {
    rejectAction({ actionId, reason });
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    typeFilter !== "all" ||
    priorityFilter !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setTypeFilter("all");
    setPriorityFilter("all");
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Autonomous Agent
          </h1>
          <p className="text-muted-foreground mt-1">{locationName}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={refreshData}
            disabled={isRefreshing}
          >
            <RefreshCw
              className={cn("h-4 w-4 mr-2", isRefreshing && "animate-spin")}
            />
            {isRefreshing ? "Refreshing..." : "Refresh"}
          </Button>
          <Badge
            variant="outline"
            className={cn(
              "text-sm px-3 py-1",
              autonomousEnabled
                ? "bg-green-500/10 text-green-400 border-green-500/20"
                : "bg-gray-500/10 text-gray-400 border-gray-500/20",
            )}
          >
            {autonomousEnabled ? (
              <>
                <Zap className="h-3 w-3 mr-1" />
                Active
              </>
            ) : (
              <>
                <PauseCircle className="h-3 w-3 mr-1" />
                Inactive
              </>
            )}
          </Badge>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase tracking-wider">
              Pending Approval
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold">{stats.pendingCount}</span>
              <span className="text-xs text-muted-foreground">actions</span>
            </div>
            <div className="flex items-center gap-1 mt-2 text-xs text-amber-400">
              <Clock className="h-3 w-3" />
              Awaiting your decision
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase tracking-wider">
              Approved Today
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold">{stats.approvedCount}</span>
              <span className="text-xs text-muted-foreground">actions</span>
            </div>
            <div className="flex items-center gap-1 mt-2 text-xs text-blue-400">
              <CheckCircle2 className="h-3 w-3" />
              Ready for execution
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase tracking-wider">
              Executed
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold">{stats.executedCount}</span>
              <span className="text-xs text-muted-foreground">completed</span>
            </div>
            <div className="flex items-center gap-1 mt-2 text-xs text-green-400">
              <PlayCircle className="h-3 w-3" />
              Successfully executed
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase tracking-wider">
              Today's Actions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold">{stats.todayActions}</span>
              <span className="text-xs text-muted-foreground">total</span>
            </div>
            <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
              <Activity className="h-3 w-3" />
              {autonomousSettings?.maxActionsPerDay || 10} limit
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Actions Queue */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between mb-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Approval Queue
              </CardTitle>
              <CardDescription>
                {stats.pendingCount === 0
                  ? "No actions pending approval"
                  : `${stats.pendingCount} action${stats.pendingCount !== 1 ? "s" : ""} awaiting your decision`}
              </CardDescription>
            </div>
            {stats.pendingCount > 0 && (
              <Badge
                variant="outline"
                className="bg-amber-500/10 text-amber-400 border-amber-500/20"
              >
                {stats.pendingCount} Pending
              </Badge>
            )}
          </div>

          {/* Search & Filters */}
          {stats.pendingCount > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search actions by reviewer, comment, or type..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <Filter className="h-4 w-4 mr-2" />
                  Filters
                  {hasActiveFilters && (
                    <Badge
                      variant="secondary"
                      className="ml-2 h-4 w-4 p-0 rounded-full"
                    >
                      !
                    </Badge>
                  )}
                </Button>
                {hasActiveFilters && (
                  <Button size="sm" variant="ghost" onClick={clearFilters}>
                    Clear
                  </Button>
                )}
              </div>

              {/* Filter Options */}
              {showFilters && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-muted/50 border">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">
                      Type
                    </label>
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="reply_to_review">
                          Reply to Review
                        </SelectItem>
                        <SelectItem value="create_post">Create Post</SelectItem>
                        <SelectItem value="create_ticket">
                          Create Ticket
                        </SelectItem>
                        <SelectItem value="send_alert">Send Alert</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">
                      Priority
                    </label>
                    <Select
                      value={priorityFilter}
                      onValueChange={setPriorityFilter}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Priorities</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    {hasActiveFilters && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={clearFilters}
                        className="w-full"
                      >
                        Clear All Filters
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Results count */}
              {hasActiveFilters && (
                <div className="text-xs text-muted-foreground">
                  Showing {filteredPendingActions.length} of{" "}
                  {pendingActions.length} pending action
                  {filteredPendingActions.length !== 1 ? "s" : ""}
                </div>
              )}
            </div>
          )}
        </CardHeader>
        <CardContent>
          {pendingActions.length === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">
                No pending actions
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                All actions have been reviewed or the agent hasn't suggested any
                actions yet.
              </p>
            </div>
          ) : filteredPendingActions.length === 0 ? (
            <div className="py-12 text-center">
              <Search className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">
                No actions match your filters
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={clearFilters}
                className="mt-2"
              >
                Clear Filters
              </Button>
            </div>
          ) : (
            <ScrollArea className="h-[600px] pr-4">
              <div className="space-y-4">
                {filteredPendingActions.map((action) => (
                  <ActionCard
                    key={action.id}
                    action={action}
                    onApprove={handleApprove}
                    onReject={handleReject}
                    isPending={true}
                    locationId={locationId}
                    locationName={locationName}
                    onUserInteraction={setIsUserInteracting}
                  />
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Activity History */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between mb-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Recent Activity
              </CardTitle>
              <CardDescription>
                Last {history.length} action{history.length !== 1 ? "s" : ""}{" "}
                (excluding pending)
              </CardDescription>
            </div>
          </div>

          {/* Search & Filters for History */}
          {history.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search history by status, type, or reviewer..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <Filter className="h-4 w-4 mr-2" />
                  Filters
                </Button>
              </div>

              {/* Filter Options for History */}
              {showFilters && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3 rounded-lg bg-muted/50 border">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">
                      Status
                    </label>
                    <Select
                      value={statusFilter}
                      onValueChange={setStatusFilter}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                        <SelectItem value="executed">Executed</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">
                      Type
                    </label>
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="reply_to_review">
                          Reply to Review
                        </SelectItem>
                        <SelectItem value="create_post">Create Post</SelectItem>
                        <SelectItem value="create_ticket">
                          Create Ticket
                        </SelectItem>
                        <SelectItem value="send_alert">Send Alert</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">
                      Priority
                    </label>
                    <Select
                      value={priorityFilter}
                      onValueChange={setPriorityFilter}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Priorities</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    {hasActiveFilters && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={clearFilters}
                        className="w-full"
                      >
                        Clear All
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Results count */}
              {hasActiveFilters &&
                filteredHistory.length !== history.length && (
                  <div className="text-xs text-muted-foreground">
                    Showing {filteredHistory.length} of {history.length} action
                    {filteredHistory.length !== 1 ? "s" : ""}
                  </div>
                )}
            </div>
          )}
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <div className="py-8 text-center">
              <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-50" />
              <p className="text-sm text-muted-foreground">No activity yet</p>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="py-8 text-center">
              <Search className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-50" />
              <p className="text-sm text-muted-foreground">
                No history matches your filters
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={clearFilters}
                className="mt-2"
              >
                Clear Filters
              </Button>
            </div>
          ) : (
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-3">
                {filteredHistory.map((action) => (
                  <ActionCard
                    key={action.id}
                    action={action}
                    onApprove={handleApprove}
                    onReject={handleReject}
                    isPending={false}
                    locationId={locationId}
                    locationName={locationName}
                    onUserInteraction={setIsUserInteracting}
                  />
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
