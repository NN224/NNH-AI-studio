"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Sparkles,
  CheckCircle2,
  Loader2,
  TrendingUp,
  MessageCircle,
  Lock,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useUserPlan } from "@/hooks/use-user-plan";
import { UpgradeModal } from "@/components/shared/upgrade-modal";

interface DailyBriefProps {
  /**
   * User's full name for personalized greeting
   */
  userName?: string;

  /**
   * Number of pending review drafts (AI-generated replies waiting for approval)
   */
  pendingDrafts: number;

  /**
   * Number of high-confidence drafts (confidence >= 0.85)
   * These can be batch-approved safely
   */
  highConfidenceDrafts: number;

  /**
   * Number of pending suggested posts
   */
  pendingSuggestedPosts: number;

  /**
   * Number of urgent reviews (1-2 stars) that need attention
   */
  urgentReviews: number;

  /**
   * Callback when "Approve All" button is clicked
   * Should handle batch approval of high-confidence drafts
   */
  onApproveAll?: () => Promise<void>;

  /**
   * Whether the approve all action is currently loading
   */
  isApprovingAll?: boolean;
}

/**
 * Daily Brief Component
 *
 * Displays a personalized greeting and summary of pending tasks.
 * Shows:
 * - Time-based greeting (Good Morning/Afternoon/Evening)
 * - Summary of pending actions
 * - "Approve All" button for high-confidence drafts
 *
 * This is a "dumb component" - receives all data via props.
 *
 * @example
 * ```tsx
 * <DailyBrief
 *   userName="Ahmed"
 *   pendingDrafts={5}
 *   highConfidenceDrafts={3}
 *   pendingSuggestedPosts={2}
 *   urgentReviews={1}
 *   onApproveAll={handleBatchApprove}
 * />
 * ```
 */
export function DailyBrief({
  userName,
  pendingDrafts,
  highConfidenceDrafts,
  pendingSuggestedPosts,
  urgentReviews,
  onApproveAll,
  isApprovingAll = false,
}: DailyBriefProps) {
  const [isApproving, setIsApproving] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // Get user's subscription plan
  const { planId, features, isLoading: isPlanLoading } = useUserPlan();
  const _isPro =
    planId === "starter" || planId === "pro" || planId === "agency";
  const canUseAI = features.ai;

  // Get time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) {
      return "Good Morning";
    } else if (hour < 18) {
      return "Good Afternoon";
    } else {
      return "Good Evening";
    }
  };

  // Get motivational message based on pending tasks
  const getMotivationalMessage = () => {
    if (urgentReviews > 0) {
      return "You have urgent reviews that need your attention.";
    }

    if (pendingDrafts === 0 && pendingSuggestedPosts === 0) {
      return "All caught up! Great job managing your online reputation.";
    }

    if (highConfidenceDrafts > 0) {
      return "AI has prepared high-quality replies for you. Review and approve when ready.";
    }

    return "Let's tackle today's tasks together.";
  };

  // Handle approve all click
  const handleApproveAll = async () => {
    // 🔒 FREEMIUM GATE: Block free users from batch approval
    if (!canUseAI) {
      setShowUpgradeModal(true);
      return;
    }

    if (!onApproveAll) {
      toast.error("Approve all functionality not configured");
      return;
    }

    if (highConfidenceDrafts === 0) {
      toast.info("No high-confidence drafts to approve");
      return;
    }

    setIsApproving(true);
    try {
      await onApproveAll();
      toast.success(`${highConfidenceDrafts} drafts approved successfully!`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to approve drafts. Please try again.",
      );
    } finally {
      setIsApproving(false);
    }
  };

  const greeting = getGreeting();
  const message = getMotivationalMessage();
  const hasPendingTasks = pendingDrafts > 0 || pendingSuggestedPosts > 0;
  const showApproveAll = highConfidenceDrafts > 0;

  return (
    <>
      <Card className="border-[#FF8C00]/20 bg-gradient-to-br from-[#0B0B0F] to-zinc-900/50">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-xl bg-gradient-to-br from-[#FF8C00] to-orange-600 flex items-center justify-center shadow-lg shadow-[#FF8C00]/20">
                <Sparkles className="size-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl">
                  {greeting}
                  {userName && (
                    <span className="text-[#FF8C00]">, {userName}</span>
                  )}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">{message}</p>
              </div>
            </div>

            {/* Approve All Button */}
            {showApproveAll && onApproveAll && (
              <Button
                onClick={handleApproveAll}
                disabled={isApproving || isApprovingAll || isPlanLoading}
                className={cn(
                  "bg-gradient-to-r from-[#FF8C00] to-orange-600 hover:from-[#FF8C00]/90 hover:to-orange-600/90",
                  !canUseAI && "relative overflow-hidden",
                )}
              >
                {isApproving || isApprovingAll ? (
                  <>
                    <Loader2 className="size-4 mr-2 animate-spin" />
                    Approving...
                  </>
                ) : (
                  <>
                    {!canUseAI && <Lock className="size-4 mr-2" />}
                    {canUseAI && <CheckCircle2 className="size-4 mr-2" />}
                    Approve All ({highConfidenceDrafts})
                    {!canUseAI && (
                      <Zap className="size-3 ml-1 text-yellow-400" />
                    )}
                  </>
                )}
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {/* Urgent Alert */}
          {urgentReviews > 0 && (
            <Alert className="mb-4 border-red-500/30 bg-red-950/20">
              <AlertDescription className="flex items-center gap-2">
                <div className="size-2 rounded-full bg-red-500 animate-pulse" />
                <span className="font-semibold">Urgent:</span>
                {urgentReviews} negative review{urgentReviews > 1 ? "s" : ""}{" "}
                (1-2 stars) need
                {urgentReviews === 1 ? "s" : ""} your immediate attention
              </AlertDescription>
            </Alert>
          )}

          {/* Task Summary */}
          {hasPendingTasks ? (
            <div className="grid gap-3 md:grid-cols-2">
              {/* Pending Drafts */}
              {pendingDrafts > 0 && (
                <div className="flex items-center gap-3 p-4 rounded-lg bg-zinc-900/50 border border-zinc-800">
                  <div className="size-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <MessageCircle className="size-5 text-blue-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      {pendingDrafts} Review Draft
                      {pendingDrafts > 1 ? "s" : ""}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {highConfidenceDrafts} High Confidence
                      </Badge>
                    </div>
                  </div>
                </div>
              )}

              {/* Pending Posts */}
              {pendingSuggestedPosts > 0 && (
                <div className="flex items-center gap-3 p-4 rounded-lg bg-zinc-900/50 border border-zinc-800">
                  <div className="size-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                    <TrendingUp className="size-5 text-purple-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      {pendingSuggestedPosts} Post Suggestion
                      {pendingSuggestedPosts > 1 ? "s" : ""}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      AI-generated content ideas
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // All Clear State
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="size-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
                <CheckCircle2 className="size-8 text-green-500" />
              </div>
              <p className="text-lg font-semibold">All Tasks Complete!</p>
              <p className="text-sm text-muted-foreground mt-1">
                No pending reviews or posts. Enjoy your day!
              </p>
            </div>
          )}

          {/* AI Learning Indicator */}
          {hasPendingTasks && (
            <div className="mt-4 p-3 rounded-lg bg-[#FF8C00]/5 border border-[#FF8C00]/20">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-[#FF8C00]" />
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-[#FF8C00]">
                    AI Learning:
                  </span>{" "}
                  Every edit you make helps the AI learn your preferences and
                  improve future suggestions.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 🔒 Upgrade Modal for Free Users */}
      <UpgradeModal
        open={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        featureName="Batch Approve AI Replies"
        featureDescription="Approve multiple high-confidence AI replies with one click"
        recommendedPlan="starter"
        previewContent={
          <div className="space-y-2">
            <div className="p-3 rounded-lg bg-zinc-900/50 border border-green-500/30">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-green-400" />
                <span className="text-sm text-gray-300">
                  {highConfidenceDrafts} high-confidence drafts ready
                </span>
              </div>
            </div>
            <p className="text-xs text-gray-400">
              Save hours every week by approving AI-generated replies in bulk
            </p>
          </div>
        }
      />
    </>
  );
}
