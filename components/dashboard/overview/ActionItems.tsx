"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { StarRating } from "@/components/ui/star-rating";
import {
  CheckCircle2,
  X,
  Edit3,
  MessageCircle,
  FileText,
  Loader2,
  Calendar,
  Image as ImageIcon,
  Brain,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { learnFromEdit } from "@/app/actions/ai-learning";
import type {
  DraftStatus,
  PostStatus,
  ReviewDraftData,
} from "@/app/data/overview";

// ==================== TYPES ====================

// Re-export types for component props (subset of full data types)
interface ReviewDraft {
  id: string;
  reviewId: string;
  draftReply: string;
  confidence: string | null;
  status: DraftStatus;
  createdAt: Date;
  review: ReviewDraftData["review"];
}

interface SuggestedPost {
  id: string;
  content: string;
  imageUrl: string | null;
  imagePrompt: string | null;
  status: PostStatus;
  scheduledFor: string | null;
  topicType: string | null;
  createdAt: Date;
}

interface ActionItemsProps {
  /**
   * Review drafts pending approval
   */
  reviewDrafts: ReviewDraft[];

  /**
   * Suggested posts pending approval
   */
  suggestedPosts: SuggestedPost[];

  /**
   * Callback when a review draft is approved
   */
  onApproveDraft?: (draftId: string) => Promise<void>;

  /**
   * Callback when a review draft is rejected
   */
  onRejectDraft?: (draftId: string) => Promise<void>;

  /**
   * Callback when a review draft is edited
   */
  onEditDraft?: (draftId: string, newReply: string) => Promise<void>;

  /**
   * Callback when a post is approved
   */
  onApprovePost?: (postId: string) => Promise<void>;

  /**
   * Callback when a post is rejected
   */
  onRejectPost?: (postId: string) => Promise<void>;
}

// ==================== COMPONENTS ====================

/**
 * Review Draft Card
 * Displays a single review draft with approve/reject/edit controls
 */
function ReviewDraftCard({
  draft,
  onApprove,
  onReject,
  onEdit,
}: {
  draft: ReviewDraft;
  onApprove?: (draftId: string) => Promise<void>;
  onReject?: (draftId: string) => Promise<void>;
  onEdit?: (draftId: string, newReply: string) => Promise<void>;
}) {
  const t = useTranslations("daily_brief");
  const locale = useLocale();
  const anonymousReviewer = t("anonymous_reviewer");
  const [isEditing, setIsEditing] = useState(false);
  const [editedReply, setEditedReply] = useState(draft.draftReply);
  const [isLoading, setIsLoading] = useState(false);
  // Store original AI text to compare against user edits (memoized, trimmed for accurate comparison)
  const originalAiText = useMemo(
    () => draft.draftReply.trim(),
    [draft.draftReply],
  );

  const confidence = draft.confidence ? parseFloat(draft.confidence) : 0;
  const isHighConfidence = confidence >= 0.85;

  const handleApprove = async () => {
    if (!onApprove) return;
    setIsLoading(true);

    try {
      // 1. Approve first (critical operation)
      await onApprove(draft.id);

      // Show immediate success
      toast.success(t("draft_approved"));

      // 2. Learn in background (non-critical, fire-and-forget)
      const finalText = editedReply.trim();
      const hasChanges = originalAiText !== finalText;

      if (hasChanges) {
        learnFromEdit({
          draftId: draft.id,
          originalText: originalAiText,
          editedText: finalText,
          wasApproved: true,
        })
          .then((result) => {
            const patternsLearned = result.data?.patternsLearned ?? 0;
            const similarity = result.data?.similarity ?? 0;

            if (result.success && patternsLearned > 0) {
              toast.info(
                <div className="flex items-start gap-2">
                  <Brain className="size-4 text-brand mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t("ai_learned_patterns", {
                        count: patternsLearned,
                        similarity: similarity.toFixed(0),
                      })}
                    </p>
                  </div>
                </div>,
              );
            }
          })
          .catch(console.error); // Log but don't fail the approve
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("failed_to_approve"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleReject = async () => {
    if (!onReject) return;
    setIsLoading(true);
    try {
      await onReject(draft.id);
      toast.success(t("draft_rejected"));
      // Note: Rejection is tracked in the database status
      // AI will learn from the pattern of rejections over time
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("failed_to_reject"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!onEdit) return;
    setIsLoading(true);
    try {
      await onEdit(draft.id, editedReply);
      setIsEditing(false);
      toast.success(t("draft_updated"));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("failed_to_update"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card
      className={cn(
        "border-blue-500/20",
        isHighConfidence && "border-green-500/30 bg-green-950/5",
      )}
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            {/* Reviewer Avatar */}
            <Avatar className="size-10">
              <AvatarFallback className="bg-blue-500/10 text-blue-500">
                {draft.review?.reviewerName?.charAt(0).toUpperCase() ||
                  anonymousReviewer.charAt(0)}
              </AvatarFallback>
            </Avatar>

            {/* Review Details */}
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-base">
                  {draft.review?.reviewerName || anonymousReviewer}
                </CardTitle>
                {draft.review?.starRating && (
                  <StarRating rating={draft.review.starRating} size="sm" />
                )}
                {isHighConfidence && (
                  <Badge variant="outline" className="text-xs bg-green-500/10">
                    {t("high_confidence")}
                  </Badge>
                )}
              </div>

              {/* Original Review Text */}
              {draft.review?.comment && (
                <CardDescription className="mt-2 text-sm">
                  "{draft.review.comment}"
                </CardDescription>
              )}

              {/* Review Date */}
              {draft.review?.reviewDate && (
                <p className="text-xs text-muted-foreground mt-1">
                  {new Intl.DateTimeFormat(locale, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  }).format(new Date(draft.review.reviewDate))}
                </p>
              )}
            </div>
          </div>

          {/* Confidence Badge */}
          <Badge variant="secondary" className="text-xs">
            {Math.round(confidence * 100)}% {t("ai_confidence")}
          </Badge>
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-4">
        {/* AI Generated Reply */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <MessageCircle className="size-4 text-brand" />
            <p className="text-sm font-semibold">{t("ai_generated_reply")}</p>
          </div>

          {isEditing ? (
            <Textarea
              value={editedReply}
              onChange={(e) => setEditedReply(e.target.value)}
              className="min-h-[100px]"
              placeholder={t("edit_reply_placeholder")}
            />
          ) : (
            <p className="text-sm text-muted-foreground bg-zinc-900/50 p-3 rounded-lg border border-zinc-800">
              {draft.draftReply}
            </p>
          )}
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-2">
        {isEditing ? (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsEditing(false);
                setEditedReply(draft.draftReply);
              }}
              disabled={isLoading}
            >
              {t("cancel")}
            </Button>
            <Button
              size="sm"
              onClick={handleSaveEdit}
              disabled={isLoading || editedReply.trim() === ""}
              className="bg-brand hover:bg-brand/90"
            >
              {isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                t("save_changes")
              )}
            </Button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(true)}
                disabled={isLoading}
              >
                <Edit3 className="size-4 mr-1" />
                {t("edit")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReject}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    <X className="size-4 mr-1" />
                    {t("reject")}
                  </>
                )}
              </Button>
            </div>
            <Button
              size="sm"
              onClick={handleApprove}
              disabled={isLoading}
              className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-500/90 hover:to-green-600/90"
            >
              {isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="size-4 mr-1" />
                  {t("approve")}
                </>
              )}
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}

/**
 * Suggested Post Card
 * Displays a single suggested post with approve/reject controls
 */
function SuggestedPostCard({
  post,
  onApprove,
  onReject,
}: {
  post: SuggestedPost;
  onApprove?: (postId: string) => Promise<void>;
  onReject?: (postId: string) => Promise<void>;
}) {
  const t = useTranslations("daily_brief");
  const locale = useLocale();
  const [isLoading, setIsLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  const handleApprove = async () => {
    if (!onApprove) return;
    setIsLoading(true);
    try {
      await onApprove(post.id);
      toast.success(t("post_approved"));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("failed_to_approve"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleReject = async () => {
    if (!onReject) return;
    setIsLoading(true);
    try {
      await onReject(post.id);
      toast.success(t("post_rejected"));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("failed_to_reject"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-purple-500/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <FileText className="size-4 text-purple-500" />
            </div>
            <CardTitle className="text-base">{t("suggested_post")}</CardTitle>
          </div>
          {post.topicType && (
            <Badge variant="outline" className="text-xs">
              {post.topicType}
            </Badge>
          )}
        </div>

        {/* Scheduled Date */}
        {post.scheduledFor && (
          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
            <Calendar className="size-3" />
            {t("suggested_for")}{" "}
            {new Intl.DateTimeFormat(locale, {
              month: "short",
              day: "numeric",
              year: "numeric",
            }).format(new Date(post.scheduledFor))}
          </div>
        )}
      </CardHeader>

      <Separator />

      <CardContent className="pt-4">
        {/* Post Content - truncated for sidebar view */}
        <p className="text-sm text-muted-foreground line-clamp-4">
          {post.content}
        </p>

        {/* Image Preview */}
        {post.imageUrl && !imageError && (
          <div className="mt-4">
            <div className="flex items-center gap-2 mb-2">
              <ImageIcon className="size-4 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">
                {t("suggested_image")}
              </p>
            </div>
            <div className="relative w-full h-64 rounded-lg border border-zinc-800 overflow-hidden">
              <Image
                src={post.imageUrl}
                alt={t("post_preview_alt")}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 50vw"
                onError={() => setImageError(true)}
                unoptimized
              />
            </div>
          </div>
        )}
        {/* Fallback for broken images */}
        {post.imageUrl && imageError && (
          <div className="mt-4 p-4 rounded-lg border border-zinc-800 bg-zinc-900/50 text-center">
            <ImageIcon className="size-8 text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-xs text-muted-foreground">{t("image_failed")}</p>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-end gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleReject}
          disabled={isLoading}
        >
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <>
              <X className="size-4 mr-1" />
              {t("reject")}
            </>
          )}
        </Button>
        <Button
          size="sm"
          onClick={handleApprove}
          disabled={isLoading}
          className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-500/90 hover:to-purple-600/90"
        >
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <>
              <CheckCircle2 className="size-4 mr-1" />
              {t("approve")}
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

// ==================== MAIN COMPONENT ====================

/**
 * Action Items Component
 *
 * Displays a list of pending actions (review drafts and suggested posts)
 * as interactive cards with approve/reject/edit controls.
 *
 * This is a "dumb component" - receives all data via props.
 *
 * @example
 * ```tsx
 * <ActionItems
 *   reviewDrafts={drafts}
 *   suggestedPosts={posts}
 *   onApproveDraft={handleApproveDraft}
 *   onRejectDraft={handleRejectDraft}
 *   onEditDraft={handleEditDraft}
 *   onApprovePost={handleApprovePost}
 *   onRejectPost={handleRejectPost}
 * />
 * ```
 */
export function ActionItems({
  reviewDrafts,
  suggestedPosts,
  onApproveDraft,
  onRejectDraft,
  onEditDraft,
  onApprovePost,
  onRejectPost,
}: ActionItemsProps) {
  const t = useTranslations("daily_brief");
  const hasDrafts = reviewDrafts.length > 0;
  const hasPosts = suggestedPosts.length > 0;
  const hasAnyItems = hasDrafts || hasPosts;

  if (!hasAnyItems) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="size-20 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
          <CheckCircle2 className="size-10 text-green-500" />
        </div>
        <h3 className="text-xl font-semibold mb-2">
          {t("no_pending_actions")}
        </h3>
        <p className="text-sm text-muted-foreground max-w-md">
          {t("all_caught_up_desc")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Review Drafts Section */}
      {hasDrafts && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <MessageCircle className="size-5 text-blue-500" />
            <h3 className="text-lg font-semibold">
              {t("review_drafts")} ({reviewDrafts.length})
            </h3>
          </div>
          <div className="grid gap-4">
            {/* Key includes status to re-initialize component state when draft is edited */}
            {reviewDrafts.map((draft) => (
              <ReviewDraftCard
                key={`${draft.id}-${draft.status}`}
                draft={draft}
                onApprove={onApproveDraft}
                onReject={onRejectDraft}
                onEdit={onEditDraft}
              />
            ))}
          </div>
        </div>
      )}

      {/* Suggested Posts Section */}
      {hasPosts && (
        <div className="grid gap-4">
          {suggestedPosts.map((post) => (
            <SuggestedPostCard
              key={post.id}
              post={post}
              onApprove={onApprovePost}
              onReject={onRejectPost}
            />
          ))}
        </div>
      )}
    </div>
  );
}
