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
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import {
  approveReviewDraftsBatch,
  approveSuggestedPost,
} from "@/app/actions/overview";
import type { BriefDraftDisplay, BriefPostDisplay } from "@/app/data/overview";
import { logWarn } from "@/lib/logger";
import { isDraftAwaitingApproval } from "@/lib/reviews/overview-review-drafts";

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
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number.parseFloat(value);
  if (Number.isNaN(parsed)) {
    logWarn("[DailyBriefCard] Invalid confidence value:", { value });
    return 0;
  }
  return parsed;
}

// ============================================================================
// Types
// ============================================================================

interface DailyBriefCardProps {
  userName: string;
  locationId: string;
  drafts: BriefDraftDisplay[];
  posts: BriefPostDisplay[];
  onRefresh?: () => void;
  onBatchApprove?: (ids: string[]) => void | Promise<void>;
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
  onBatchApprove,
}: DailyBriefCardProps): React.JSX.Element {
  const t = useTranslations("daily_brief");
  const locale = useLocale();
  const prefersReducedMotion = useReducedMotion();
  const shouldReduceMotion = prefersReducedMotion === true;

  // Separate transitions for different actions to avoid conflicts
  const [isApprovingAll, startApprovingAllTransition] = useTransition();
  const [, startApprovingPostTransition] = useTransition();

  // Track optimistically approved IDs to avoid race conditions with prop updates
  const [approvedDraftIds, setApprovedDraftIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [approvedPostIds, setApprovedPostIds] = useState<Set<string>>(
    () => new Set(),
  );

  // Track per-post loading states
  const [approvingPosts, setApprovingPosts] = useState<Set<string>>(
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

  const pendingDrafts = visibleDrafts.filter((d) =>
    isDraftAwaitingApproval(d.status),
  );
  const pendingPosts = visiblePosts.filter((p) => p.status === "pending");
  const highConfidenceDrafts = pendingDrafts.filter(
    (d) => parseConfidence(d.confidence) >= HIGH_CONFIDENCE_THRESHOLD,
  );

  // Clear optimistic state when props actually reflect the change
  const clearApprovedDraftIds = useCallback((ids: string[]): void => {
    setApprovedDraftIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  }, []);

  const clearApprovedPostIds = useCallback((ids: string[]): void => {
    setApprovedPostIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  }, []);

  // Handle approve all drafts
  const handleApproveAll = (): void => {
    if (highConfidenceDrafts.length === 0) return;

    const draftIds = highConfidenceDrafts.map((d) => d.id);

    // Optimistic update - add IDs to approved set
    setApprovedDraftIds((prev) => new Set([...prev, ...draftIds]));

    // Notify parent for optimistic update
    void onBatchApprove?.(draftIds);

    toast.promise(
      new Promise((resolve, reject) => {
        startApprovingAllTransition(async () => {
          try {
            const result = await approveReviewDraftsBatch({
              locationId,
              draftIds,
            });

            if (result.success) {
              resolve(result);
              onRefresh?.();
              // Clear optimistic IDs after successful refresh
              clearApprovedDraftIds(draftIds);
            } else {
              const errorMessage = result.error ?? t("failed_to_approve");
              reject(new Error(errorMessage));
              onRefresh?.(); // Rollback in parent
            }
          } catch (error) {
            reject(error);
            // Revert optimistic update on error
            clearApprovedDraftIds(draftIds);
            onRefresh?.(); // Rollback in parent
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
  const handleApprovePost = (postId: string): void => {
    // Set loading state for this specific post
    setApprovingPosts((prev) => new Set([...prev, postId]));

    // Optimistic update - add ID to approved set
    setApprovedPostIds((prev) => new Set([...prev, postId]));

    toast.promise(
      new Promise((resolve, reject) => {
        startApprovingPostTransition(async () => {
          try {
            const result = await approveSuggestedPost({ postId });

            if (result.success) {
              resolve(result);
              onRefresh?.();
              // Clear optimistic ID after successful refresh
              clearApprovedPostIds([postId]);
            } else {
              const errorMessage = result.error ?? t("failed_to_approve");
              reject(new Error(errorMessage));
            }
          } catch (error) {
            reject(error);
            // Revert optimistic update on error
            clearApprovedPostIds([postId]);
          } finally {
            // Clear loading state for this post
            setApprovingPosts((prev) => {
              const next = new Set(prev);
              next.delete(postId);
              return next;
            });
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

  // Handle copy post content
  const handleCopyPost = async (content: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success(t("text_copied") || "Text copied to clipboard!");
    } catch {
      toast.error(t("copy_failed") || "Failed to copy text");
    }
  };

  // If no pending items, show success state
  if (pendingDrafts.length === 0 && pendingPosts.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="border border-green-500/20 bg-zinc-950/40 backdrop-blur-xl rounded-2xl shadow-xl p-6 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-emerald-500/5 pointer-events-none" />
          <div className="flex items-center gap-3 relative z-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
              <CheckCircle2 className="h-6 w-6 text-green-500" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">
                {t("all_updated")} ✨
              </h3>
              <p className="text-sm text-zinc-400">{t("no_pending_tasks")}</p>
            </div>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        whileHover={{ scale: 1.005 }}
        className="border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl shadow-2xl relative overflow-hidden group"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none group-hover:from-brand/10 transition-colors duration-500" />

        {/* Header Content */}
        <div className="p-6 relative z-10">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <motion.div
                className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand to-orange-600 shadow-lg shadow-brand/20"
                animate={
                  shouldReduceMotion
                    ? {}
                    : {
                        boxShadow: [
                          "0 0 0 0 rgba(249, 115, 22, 0.4)",
                          "0 0 0 10px rgba(249, 115, 22, 0)",
                        ],
                      }
                }
                transition={
                  shouldReduceMotion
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
                <h2 className="text-2xl font-bold text-white">
                  {t(getGreetingKey())}، {userName}! ☀️
                </h2>
                <p className="text-sm text-zinc-400">{t("prepared_tasks")}</p>
              </div>
            </div>
            {highConfidenceDrafts.length > 0 && (
              <Badge
                variant="outline"
                className="text-xs border-brand/20 bg-brand/5 text-brand backdrop-blur-md"
              >
                <Clock className="mr-1 h-3 w-3" />
                {t("action_needed")}
              </Badge>
            )}
          </div>
        </div>

        {/* Main Content Sections */}
        <div className="px-6 pb-6 space-y-6 relative z-10">
          {/* Pending Drafts Section */}
          <AnimatePresence mode="popLayout">
            {pendingDrafts.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
                    <span className="text-lg">📬</span>
                    {pendingDrafts.length} {t("replies_ready")}
                  </h3>
                  {highConfidenceDrafts.length > 0 && (
                    <span className="text-xs text-zinc-500">
                      {highConfidenceDrafts.length} {t("high_confidence")} (
                      {">"}
                      85%)
                    </span>
                  )}
                </div>

                {highConfidenceDrafts.length > 0 && (
                  <motion.div
                    layout
                    className="rounded-xl border border-green-500/20 bg-green-500/5 p-4 backdrop-blur-md shadow-inner"
                  >
                    <p className="mb-3 text-sm text-zinc-400">
                      {highConfidenceDrafts.length} {t("ready_to_publish")}
                    </p>
                    <Button
                      onClick={handleApproveAll}
                      disabled={isApprovingAll}
                      aria-label={`${t("approve_all")} ${highConfidenceDrafts.length} ${t("replies_ready")}`}
                      className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg shadow-green-900/20"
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
                  </motion.div>
                )}

                {pendingDrafts.length > highConfidenceDrafts.length && (
                  <motion.div
                    layout
                    className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 backdrop-blur-md shadow-inner"
                  >
                    <p className="text-sm text-amber-500/90 flex items-center gap-2">
                      <span className="text-lg">⚠️</span>
                      {pendingDrafts.length - highConfidenceDrafts.length}{" "}
                      {t("needs_your_review")}
                    </p>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pending Posts Section */}
          <AnimatePresence mode="popLayout">
            {pendingPosts.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-3"
              >
                <h3 className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
                  <span className="text-lg">📝</span>
                  {pendingPosts.length}{" "}
                  {pendingPosts.length === 1
                    ? t("suggested_post")
                    : t("suggested_posts")}
                </h3>

                {pendingPosts.slice(0, 1).map((post) => {
                  const postContent = post.content;
                  const hasPostContent = postContent !== "";
                  const displayContent = hasPostContent
                    ? postContent
                    : t("no_content");
                  const scheduledFor = post.scheduledFor ?? "";
                  const hasScheduledFor = scheduledFor !== "";
                  const scheduleLabel = hasScheduledFor
                    ? `${t("scheduled")}: ${new Intl.DateTimeFormat(locale, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      }).format(new Date(scheduledFor))}`
                    : t("not_scheduled");

                  return (
                    <motion.div
                      key={post.id}
                      layout
                      className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 backdrop-blur-md shadow-inner"
                    >
                      <p className="mb-3 line-clamp-2 text-sm text-zinc-300 italic">
                        "{displayContent}"
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-zinc-500 flex items-center gap-1">
                          <Clock className="size-3" />
                          {scheduleLabel}
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              void handleCopyPost(post.content);
                            }}
                            className="border-white/10 hover:bg-white/5 text-zinc-300"
                            aria-label={t("copy_text") || "Copy text"}
                          >
                            <Copy className="mr-1.5 h-3.5 w-3.5" />
                            {t("copy_text") || "Copy text"}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleApprovePost(post.id)}
                            disabled={approvingPosts.has(post.id)}
                            variant="outline"
                            className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                            aria-label={t("mark_as_posted") || "Mark as posted"}
                          >
                            {approvingPosts.has(post.id) ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <Check className="mr-1.5 h-3.5 w-3.5" />
                                {t("mark_as_posted") || "Mark as posted"}
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* CTA Footer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="border-t border-white/5 pt-4"
          >
            <p className="text-center text-xs text-zinc-500 italic">
              ✨ {t("every_approval_helps")}
            </p>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
}
