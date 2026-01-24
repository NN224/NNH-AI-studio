"use client";

/**
 * Daily Brief Card Component
 *
 * Shows a beautiful welcome message with pending drafts and posts.
 * Features:
 * - Framer Motion animations
 * - Batch approval
 * - Optimistic UI updates
 * - Toast notifications
 */

import { useState, useTransition, useMemo, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles, CheckCircle2, Clock, Send, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import {
  approveAllDraftsAction,
  approvePostAction,
} from "@/app/actions/dashboard-bridge";

// ============================================================================
// Constants
// ============================================================================

/**
 * Minimum confidence score to qualify for "Approve All" batch action
 * Drafts with confidence >= 85% are considered high-confidence
 */
const HIGH_CONFIDENCE_THRESHOLD = 0.85;

// ============================================================================
// Helper Functions
// ============================================================================

function getGreetingKey(): "good_morning" | "good_afternoon" | "good_evening" {
  const hour = new Date().getHours();
  if (hour < 12) return "good_morning";
  if (hour < 18) return "good_afternoon";
  return "good_evening";
}

/**
 * Safely parse confidence value to number
 * Returns 0 for null, undefined, or invalid values
 */
function parseConfidence(value: string | null | undefined): number {
  if (!value) return 0;
  const parsed = Number.parseFloat(value);
  if (Number.isNaN(parsed)) {
    console.warn("[DailyBriefCard] Invalid confidence value:", value);
    return 0;
  }
  return parsed;
}

// ============================================================================
// Types
// ============================================================================

interface ReviewDraft {
  id: string;
  reviewId: string;
  draftReply: string;
  confidence: string | null;
  status: "pending" | "approved" | "rejected" | "edited";
  createdAt: Date;
}

interface SuggestedPost {
  id: string;
  content: string;
  status: "pending" | "approved" | "rejected";
  scheduledFor: string | null;
  topicType: string | null;
  createdAt: Date;
}

interface DailyBriefCardProps {
  userName: string;
  locationId: string;
  drafts: ReviewDraft[];
  posts: SuggestedPost[];
  onRefresh?: () => void;
}

// ============================================================================
// Component
// ============================================================================

export function DailyBriefCard({
  userName,
  locationId,
  drafts,
  posts,
  onRefresh,
}: DailyBriefCardProps) {
  const t = useTranslations("daily_brief");
  const locale = useLocale();
  const prefersReducedMotion = useReducedMotion();

  // Separate transitions for different actions to avoid conflicts
  const [isApprovingAll, startApprovingAllTransition] = useTransition();
  const [isApprovingPost, startApprovingPostTransition] = useTransition();

  // Track optimistically approved IDs to avoid race conditions with prop updates
  const [approvedDraftIds, setApprovedDraftIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [approvedPostIds, setApprovedPostIds] = useState<Set<string>>(
    () => new Set(),
  );

  // Filter out optimistically approved items from props
  const visibleDrafts = useMemo(
    () => drafts.filter((d) => !approvedDraftIds.has(d.id)),
    [drafts, approvedDraftIds],
  );

  const visiblePosts = useMemo(
    () => posts.filter((p) => !approvedPostIds.has(p.id)),
    [posts, approvedPostIds],
  );

  const pendingDrafts = visibleDrafts.filter((d) => d.status === "pending");
  const pendingPosts = visiblePosts.filter((p) => p.status === "pending");
  const highConfidenceDrafts = pendingDrafts.filter(
    (d) => parseConfidence(d.confidence) >= HIGH_CONFIDENCE_THRESHOLD,
  );

  // Clear optimistic state when props actually reflect the change
  const clearApprovedDraftIds = useCallback((ids: string[]) => {
    setApprovedDraftIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  }, []);

  const clearApprovedPostIds = useCallback((ids: string[]) => {
    setApprovedPostIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  }, []);

  // Handle approve all drafts
  const handleApproveAll = () => {
    if (highConfidenceDrafts.length === 0) return;

    const draftIds = highConfidenceDrafts.map((d) => d.id);

    // Optimistic update - add IDs to approved set
    setApprovedDraftIds((prev) => new Set([...prev, ...draftIds]));

    toast.promise(
      new Promise((resolve, reject) => {
        startApprovingAllTransition(async () => {
          try {
            const result = await approveAllDraftsAction({
              locationId,
              draftIds,
            });

            if (result.success) {
              resolve(result);
              onRefresh?.();
              // Clear optimistic IDs after successful refresh
              clearApprovedDraftIds(draftIds);
            } else {
              reject(new Error(result.error || t("failed_to_approve")));
            }
          } catch (error) {
            reject(error);
            // Revert optimistic update on error
            clearApprovedDraftIds(draftIds);
          }
        });
      }),
      {
        loading: t("approving"),
        success: t("draft_approved"),
        error: t("failed_to_approve"),
      },
    );
  };

  // Handle approve single post
  const handleApprovePost = (postId: string) => {
    // Optimistic update - add ID to approved set
    setApprovedPostIds((prev) => new Set([...prev, postId]));

    toast.promise(
      new Promise((resolve, reject) => {
        startApprovingPostTransition(async () => {
          try {
            const result = await approvePostAction({ postId });

            if (result.success) {
              resolve(result);
              onRefresh?.();
              // Clear optimistic ID after successful refresh
              clearApprovedPostIds([postId]);
            } else {
              reject(new Error(result.error || t("failed_to_approve")));
            }
          } catch (error) {
            reject(error);
            // Revert optimistic update on error
            clearApprovedPostIds([postId]);
          }
        });
      }),
      {
        loading: t("approving"),
        success: t("post_approved"),
        error: t("failed_to_approve"),
      },
    );
  };

  // If no pending items, show success state
  if (pendingDrafts.length === 0 && pendingPosts.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="border-green-500/20 bg-gradient-to-br from-green-500/5 to-emerald-500/5">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
                <CheckCircle2 className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">{t("all_updated")} ✨</h3>
                <p className="text-sm text-muted-foreground">
                  {t("no_pending_tasks")}
                </p>
              </div>
            </div>
          </CardHeader>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="border-orange-500/20 bg-gradient-to-br from-orange-500/5 to-yellow-500/5">
        <CardHeader>
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <motion.div
                className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-yellow-500"
                animate={
                  prefersReducedMotion
                    ? {}
                    : {
                        boxShadow: [
                          "0 0 0 0 rgba(249, 115, 22, 0)",
                          "0 0 0 10px rgba(249, 115, 22, 0)",
                        ],
                      }
                }
                transition={
                  prefersReducedMotion
                    ? {}
                    : {
                        duration: 2,
                        repeat: Infinity,
                        repeatType: "loop",
                      }
                }
              >
                <Sparkles className="h-6 w-6 text-white" />
              </motion.div>
              <div>
                <h2 className="text-2xl font-bold">
                  {t(getGreetingKey())}، {userName}! ☀️
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t("prepared_tasks")}
                </p>
              </div>
            </div>
            {highConfidenceDrafts.length > 0 && (
              <Badge variant="secondary" className="text-xs">
                <Clock className="mr-1 h-3 w-3" />
                {t("action_needed")}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Pending Drafts Section */}
          {pendingDrafts.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-muted-foreground">
                  📬 {pendingDrafts.length} {t("replies_ready")}
                </h3>
                {highConfidenceDrafts.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {highConfidenceDrafts.length} {t("high_confidence")} ({">"}
                    85%)
                  </span>
                )}
              </div>

              {highConfidenceDrafts.length > 0 && (
                <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-4">
                  <p className="mb-3 text-sm text-muted-foreground">
                    {highConfidenceDrafts.length} {t("ready_to_publish")}
                  </p>
                  <Button
                    onClick={handleApproveAll}
                    disabled={isApprovingAll}
                    aria-label={`${t("approve_all")} ${highConfidenceDrafts.length} ${t("replies_ready")}`}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                  >
                    {isApprovingAll ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {t("approving")}
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        {t("approve_all")} ({highConfidenceDrafts.length})
                      </>
                    )}
                  </Button>
                </div>
              )}

              {pendingDrafts.length > highConfidenceDrafts.length && (
                <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
                  <p className="text-sm text-amber-700 dark:text-amber-400">
                    ⚠️ {pendingDrafts.length - highConfidenceDrafts.length}{" "}
                    {t("needs_your_review")}
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {/* Pending Posts Section */}
          {pendingPosts.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="space-y-3"
            >
              <h3 className="text-sm font-semibold text-muted-foreground">
                📝 {pendingPosts.length}{" "}
                {pendingPosts.length === 1
                  ? t("suggested_post")
                  : t("suggested_posts")}
              </h3>

              {pendingPosts.slice(0, 1).map((post) => (
                <div
                  key={post.id}
                  className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4"
                >
                  <p className="mb-3 line-clamp-2 text-sm">
                    {post.content || t("no_content")}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {post.scheduledFor
                        ? `${t("scheduled")}: ${new Intl.DateTimeFormat(
                            locale,
                            {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            },
                          ).format(new Date(post.scheduledFor))}`
                        : t("not_scheduled")}
                    </span>
                    <Button
                      size="sm"
                      onClick={() => handleApprovePost(post.id)}
                      disabled={isApprovingPost}
                      variant="outline"
                      aria-label={t("approve_and_publish")}
                    >
                      {isApprovingPost ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4" />
                          {t("approve_and_publish")}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {/* CTA Footer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="border-t pt-4"
          >
            <p className="text-center text-xs text-muted-foreground">
              💡 {t("every_approval_helps")}
            </p>
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
