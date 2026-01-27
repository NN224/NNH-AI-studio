"use client";

import { useState, useMemo, useTransition } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { CardTitle, CardDescription } from "@/components/ui/card";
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
import { format } from "date-fns";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { learnFromEdit } from "@/app/actions/ai-learning";

// ==================== TYPES ====================

type DraftStatus = "pending" | "approved" | "rejected" | "edited";
type PostStatus = "pending" | "approved" | "rejected";

interface ReviewDraft {
  id: string;
  reviewId: string;
  draftReply: string;
  confidence: string | null;
  status: DraftStatus;
  createdAt: Date;
  review: {
    reviewerName: string;
    starRating: number | null;
    comment: string | null;
    reviewDate: Date | null;
  } | null;
}

interface SuggestedPost {
  id: string;
  content: string;
  imageUrl: string | null;
  imagePrompt: string | null;
  imageAlt?: string | null;
  title?: string | null;
  status: PostStatus;
  scheduledFor: string | null;
  topicType: string | null;
  createdAt: Date;
}

interface ActionItemsProps {
  reviewDrafts: ReviewDraft[];
  suggestedPosts: SuggestedPost[];
  onApproveDraft?: (draftId: string) => void;
  onRejectDraft?: (draftId: string) => void;
  onEditDraft?: (draftId: string, newReply: string) => void;
  onApprovePost?: (postId: string) => void;
  onRejectPost?: (postId: string) => void;
}

// ==================== COMPONENTS ====================

/**
 * Review Draft Card
 */
function ReviewDraftCard({
  draft,
  onApprove,
  onReject,
  onEdit,
}: {
  draft: ReviewDraft;
  onApprove?: (draftId: string) => void;
  onReject?: (draftId: string) => void;
  onEdit?: (draftId: string, newReply: string) => void;
}) {
  const t = useTranslations("daily_brief");
  const [isEditing, setIsEditing] = useState(false);
  const [editedReply, setEditedReply] = useState(draft.draftReply);
  const [isLoading, setIsLoading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const originalAiText = useMemo(
    () => draft.draftReply.trim(),
    [draft.draftReply],
  );

  const confidence = draft.confidence ? Number.parseFloat(draft.confidence) : 0;
  const isHighConfidence = confidence >= 0.85;

  const handleApprove = () => {
    if (!onApprove) return;
    startTransition(async () => {
      try {
        await onApprove(draft.id);
        toast.success(t("draft_approved"));
      } catch {
        toast.error(t("failed_to_approve"));
      }
    });
  };

  const handleReject = () => {
    if (!onReject) return;
    startTransition(async () => {
      try {
        await onReject(draft.id);
        toast.success(t("draft_rejected"));
      } catch {
        toast.error(t("failed_to_reject"));
      }
    });
  };

  const handleSaveEdit = async () => {
    if (!onEdit) return;
    setIsLoading(true);
    try {
      onEdit(draft.id, editedReply);
      const hasUserEdits = editedReply.trim() !== originalAiText;
      if (hasUserEdits) {
        await learnFromEdit({
          draftId: draft.id,
          originalText: originalAiText,
          editedText: editedReply.trim(),
          wasApproved: true,
        });
      }
      setIsEditing(false);
      toast.success(t("draft_updated"));
    } catch {
      toast.error(t("failed_to_update"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl p-4 shadow-xl space-y-3 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none" />
      <div className="pb-1 relative z-10">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              <AvatarFallback className="bg-zinc-800 text-zinc-400">
                {draft.review?.reviewerName?.charAt(0) || "?"}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-sm font-medium">
                {draft.review?.reviewerName || t("anonymous")}
              </CardTitle>
              {draft.review?.starRating && (
                <StarRating rating={draft.review.starRating} size="sm" />
              )}
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "text-xs",
              isHighConfidence
                ? "border-green-500/30 text-green-400"
                : "border-amber-500/30 text-amber-400",
            )}
          >
            <Brain className="size-3 mr-1" />
            {Math.round(confidence * 100)}%
          </Badge>
        </div>
        {draft.review?.comment && (
          <CardDescription className="mt-2 text-zinc-400 italic">
            &ldquo;{draft.review.comment}&rdquo;
          </CardDescription>
        )}
      </div>
      <div className="space-y-3 relative z-10">
        {isEditing ? (
          <Textarea
            value={editedReply}
            onChange={(e) => setEditedReply(e.target.value)}
            className="min-h-[100px] bg-zinc-900/50 border-white/10 focus:border-brand/50"
          />
        ) : (
          <p className="text-sm text-zinc-300">{draft.draftReply}</p>
        )}
      </div>
      <Separator className="bg-white/5 relative z-10" />
      <div className="pt-1 flex flex-wrap gap-2 relative z-10">
        {isEditing ? (
          <>
            <Button
              size="sm"
              onClick={handleSaveEdit}
              disabled={isLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              {isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                t("save")
              )}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setIsEditing(false);
                setEditedReply(draft.draftReply);
              }}
            >
              {t("cancel")}
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              onClick={handleApprove}
              disabled={isPending || isLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              {isPending || isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="size-4 mr-1" />
                  {t("approve")}
                </>
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsEditing(true)}
              disabled={isPending || isLoading}
            >
              <Edit3 className="size-4 mr-1" />
              {t("edit")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleReject}
              disabled={isPending || isLoading}
              className="text-red-400 hover:text-red-300"
            >
              <X className="size-4 mr-1" />
              {t("reject")}
            </Button>
          </>
        )}
      </div>
    </motion.div>
  );
}

/**
 * Suggested Post Card
 */
function SuggestedPostCard({
  post,
  onApprove,
  onReject,
}: {
  post: SuggestedPost;
  onApprove?: (postId: string) => void;
  onReject?: (postId: string) => void;
}) {
  const t = useTranslations("daily_brief");
  const [isLoading, setIsLoading] = useState(false);

  const handleApprove = () => {
    if (!onApprove) return;
    setIsLoading(true);
    try {
      onApprove(post.id);
      toast.success(t("post_approved"));
    } catch {
      toast.error(t("failed_to_approve_post"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleReject = () => {
    if (!onReject) return;
    setIsLoading(true);
    try {
      onReject(post.id);
      toast.success(t("post_rejected"));
    } catch {
      toast.error(t("failed_to_reject_post"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl p-4 shadow-xl space-y-3 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none" />
      <div className="pb-1 relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-blue-400" />
            <CardTitle className="text-sm font-medium">
              {post.topicType || t("suggested_post")}
            </CardTitle>
          </div>
          {post.scheduledFor && (
            <Badge variant="outline" className="text-xs">
              <Calendar className="size-3 mr-1" />
              {format(new Date(post.scheduledFor), "MMM d")}
            </Badge>
          )}
        </div>
      </div>
      <div className="space-y-3 relative z-10">
        <p className="text-sm text-zinc-300">{post.content}</p>
        {post.imageUrl && (
          <div className="relative aspect-video rounded-lg overflow-hidden bg-zinc-800">
            <Image
              src={post.imageUrl}
              alt={
                post.imageAlt ||
                `Image for ${post.title || post.topicType || "post"}`
              }
              fill
              className="object-cover"
            />
          </div>
        )}
        {post.imagePrompt && !post.imageUrl && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-zinc-800/50 border border-zinc-700">
            <ImageIcon className="size-4 text-zinc-500" />
            <span className="text-xs text-zinc-500">{post.imagePrompt}</span>
          </div>
        )}
      </div>
      <Separator className="bg-white/5 relative z-10" />
      <div className="pt-1 flex flex-wrap gap-2 relative z-10">
        <Button
          size="sm"
          onClick={handleApprove}
          disabled={isLoading}
          className="bg-green-600 hover:bg-green-700"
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
        <Button
          size="sm"
          variant="ghost"
          onClick={handleReject}
          disabled={isLoading}
          className="text-red-400 hover:text-red-300"
        >
          <X className="size-4 mr-1" />
          {t("reject")}
        </Button>
      </div>
    </motion.div>
  );
}

// ==================== MAIN COMPONENT ====================

/**
 * ActionItems Component
 * Displays pending review drafts and suggested posts for approval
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
