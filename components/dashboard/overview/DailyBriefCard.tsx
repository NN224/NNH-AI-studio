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

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { Sparkles, CheckCircle2, Clock, Send, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  approveAllDraftsAction,
  approvePostAction,
} from "@/app/actions/dashboard-bridge";

// ============================================================================
// Types
// ============================================================================

interface ReviewDraft {
  id: string;
  reviewId: string;
  draftReply: string;
  confidence: string;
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
  const [isPending, startTransition] = useTransition();
  const [optimisticDrafts, setOptimisticDrafts] = useState(drafts);
  const [optimisticPosts, setOptimisticPosts] = useState(posts);

  const pendingDrafts = optimisticDrafts.filter((d) => d.status === "pending");
  const pendingPosts = optimisticPosts.filter((p) => p.status === "pending");
  const highConfidenceDrafts = pendingDrafts.filter(
    (d) => parseFloat(d.confidence) >= 0.85,
  );

  // Handle approve all drafts
  const handleApproveAll = () => {
    if (highConfidenceDrafts.length === 0) return;

    // Optimistic update
    setOptimisticDrafts((prev) =>
      prev.map((d) =>
        highConfidenceDrafts.some((hd) => hd.id === d.id)
          ? { ...d, status: "approved" as const }
          : d,
      ),
    );

    toast.promise(
      new Promise((resolve, reject) => {
        startTransition(async () => {
          try {
            const result = await approveAllDraftsAction({
              locationId,
              draftIds: highConfidenceDrafts.map((d) => d.id),
            });

            if (result.success) {
              resolve(result);
              onRefresh?.();
            } else {
              reject(new Error(result.error || "Failed"));
            }
          } catch (error) {
            reject(error);
            // Revert optimistic update
            setOptimisticDrafts(drafts);
          }
        });
      }),
      {
        loading: `جاري اعتماد ${highConfidenceDrafts.length} ردود...`,
        success: `تم اعتماد ${highConfidenceDrafts.length} ردود بنجاح! 🎉`,
        error: "فشل الاعتماد. حاول مرة أخرى",
      },
    );
  };

  // Handle approve single post
  const handleApprovePost = (postId: string) => {
    // Optimistic update
    setOptimisticPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, status: "approved" as const } : p,
      ),
    );

    toast.promise(
      new Promise((resolve, reject) => {
        startTransition(async () => {
          try {
            const result = await approvePostAction({ postId });

            if (result.success) {
              resolve(result);
              onRefresh?.();
            } else {
              reject(new Error(result.error || "Failed"));
            }
          } catch (error) {
            reject(error);
            // Revert optimistic update
            setOptimisticPosts(posts);
          }
        });
      }),
      {
        loading: "جاري اعتماد المنشور...",
        success: "تم اعتماد المنشور بنجاح! 🎉",
        error: "فشل اعتماد المنشور. حاول مرة أخرى",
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
                <h3 className="text-lg font-semibold">كل شيء محدّث! ✨</h3>
                <p className="text-sm text-muted-foreground">
                  لا توجد مهام معلقة الآن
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
                animate={{
                  boxShadow: [
                    "0 0 0 0 rgba(249, 115, 22, 0)",
                    "0 0 0 10px rgba(249, 115, 22, 0)",
                  ],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  repeatType: "loop",
                }}
              >
                <Sparkles className="h-6 w-6 text-white" />
              </motion.div>
              <div>
                <h2 className="text-2xl font-bold">
                  صباح الخير، {userName}! ☀️
                </h2>
                <p className="text-sm text-muted-foreground">
                  جهزت لك بعض المهام السريعة
                </p>
              </div>
            </div>
            {highConfidenceDrafts.length > 0 && (
              <Badge variant="secondary" className="text-xs">
                <Clock className="mr-1 h-3 w-3" />
                معلق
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
                  📬 {pendingDrafts.length} ردود جاهزة
                </h3>
                {highConfidenceDrafts.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {highConfidenceDrafts.length} بثقة عالية ({">"} 85%)
                  </span>
                )}
              </div>

              {highConfidenceDrafts.length > 0 && (
                <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-4">
                  <p className="mb-3 text-sm text-muted-foreground">
                    {highConfidenceDrafts.length} ردود جاهزة للنشر مباشرة
                  </p>
                  <Button
                    onClick={handleApproveAll}
                    disabled={isPending}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        جاري الاعتماد...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        اعتمد {highConfidenceDrafts.length} ردود
                      </>
                    )}
                  </Button>
                </div>
              )}

              {pendingDrafts.length > highConfidenceDrafts.length && (
                <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                  <p className="text-sm text-amber-700 dark:text-amber-400">
                    ⚠️ {pendingDrafts.length - highConfidenceDrafts.length} ردود
                    تحتاج نظرتك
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
                📝 {pendingPosts.length} منشور مقترح
              </h3>

              {pendingPosts.slice(0, 1).map((post) => (
                <div
                  key={post.id}
                  className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4"
                >
                  <p className="mb-3 line-clamp-2 text-sm">
                    {post.content.substring(0, 150)}...
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {post.scheduledFor
                        ? `مجدول: ${new Date(post.scheduledFor).toLocaleDateString("ar")}`
                        : "غير مجدول"}
                    </span>
                    <Button
                      size="sm"
                      onClick={() => handleApprovePost(post.id)}
                      disabled={isPending}
                      variant="outline"
                    >
                      {isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4" />
                          اعتمد ونشر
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
              💡 كل اعتماد يساعدني على فهمك أكثر وتحسين المسودات القادمة
            </p>
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
