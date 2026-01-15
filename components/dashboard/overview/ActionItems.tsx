"use client";

import { useState, useEffect } from "react";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle2,
  X,
  Edit3,
  Star,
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
import { learnFromEdit } from "@/app/actions/ai-learning";

// ==================== TYPES ====================

interface ReviewDraft {
  id: string;
  reviewId: string;
  draftReply: string;
  confidence: string | null;
  status: string;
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
  const [isEditing, setIsEditing] = useState(false);
  const [editedReply, setEditedReply] = useState(draft.draftReply);
  const [isLoading, setIsLoading] = useState(false);
  // Store original AI text to compare against user edits
  const [originalAiText] = useState(draft.draftReply);

  const confidence = draft.confidence ? parseFloat(draft.confidence) : 0;
  const isHighConfidence = confidence >= 0.85;

  const handleApprove = async () => {
    if (!onApprove) return;
    setIsLoading(true);
    try {
      // First, approve the draft
      await onApprove(draft.id);

      // Then, learn from any edits the user made
      const finalText = editedReply.trim();
      const hasChanges = originalAiText !== finalText;

      // Call AI Learning action to analyze edits and store preferences
      const learningResult = await learnFromEdit({
        draftId: draft.id,
        originalText: originalAiText,
        editedText: finalText,
        wasApproved: true,
      });

      // Show success with learning insights
      const patternsLearned = learningResult.data?.patternsLearned ?? 0;
      const similarity = learningResult.data?.similarity ?? 0;

      if (learningResult.success && hasChanges && patternsLearned > 0) {
        toast.success(
          <div className="flex items-start gap-2">
            <Brain className="size-4 text-[#FF8C00] mt-0.5" />
            <div>
              <p className="font-semibold">Draft approved!</p>
              <p className="text-xs text-muted-foreground">
                AI learned {patternsLearned} pattern
                {patternsLearned > 1 ? "s" : ""} from your edits (
                {similarity.toFixed(0)}% similarity)
              </p>
            </div>
          </div>,
        );
      } else {
        toast.success("Draft approved!");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to approve draft",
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
      toast.success("Draft rejected");
      // Note: Rejection is tracked in the database status
      // AI will learn from the pattern of rejections over time
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to reject draft",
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
      toast.success("Draft updated!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update draft",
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
                {draft.review?.reviewerName?.charAt(0).toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>

            {/* Review Details */}
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-base">
                  {draft.review?.reviewerName || "Anonymous"}
                </CardTitle>
                {draft.review?.starRating && (
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "size-3",
                          i < (draft.review?.starRating || 0)
                            ? "fill-yellow-500 text-yellow-500"
                            : "text-muted-foreground",
                        )}
                      />
                    ))}
                  </div>
                )}
                {isHighConfidence && (
                  <Badge variant="outline" className="text-xs bg-green-500/10">
                    High Confidence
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
                  {format(new Date(draft.review.reviewDate), "MMM d, yyyy")}
                </p>
              )}
            </div>
          </div>

          {/* Confidence Badge */}
          <Badge variant="secondary" className="text-xs">
            {Math.round(confidence * 100)}% AI
          </Badge>
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-4">
        {/* AI Generated Reply */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <MessageCircle className="size-4 text-[#FF8C00]" />
            <p className="text-sm font-semibold">AI-Generated Reply</p>
          </div>

          {isEditing ? (
            <Textarea
              value={editedReply}
              onChange={(e) => setEditedReply(e.target.value)}
              className="min-h-[100px]"
              placeholder="Edit the reply..."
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
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSaveEdit}
              disabled={isLoading || editedReply.trim() === ""}
              className="bg-[#FF8C00] hover:bg-[#FF8C00]/90"
            >
              {isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                "Save Changes"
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
                Edit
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
                    Reject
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
                  Approve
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
  const [isLoading, setIsLoading] = useState(false);

  const handleApprove = async () => {
    if (!onApprove) return;
    setIsLoading(true);
    try {
      await onApprove(post.id);
      toast.success("Post approved!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to approve post",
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
      toast.success("Post rejected");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to reject post",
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
            <CardTitle className="text-base">Suggested Post</CardTitle>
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
            Suggested for: {format(new Date(post.scheduledFor), "MMM d, yyyy")}
          </div>
        )}
      </CardHeader>

      <Separator />

      <CardContent className="pt-4">
        {/* Post Content */}
        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
          {post.content}
        </p>

        {/* Image Preview */}
        {post.imageUrl && (
          <div className="mt-4">
            <div className="flex items-center gap-2 mb-2">
              <ImageIcon className="size-4 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Suggested Image</p>
            </div>
            <img
              src={post.imageUrl}
              alt="Post preview"
              className="w-full rounded-lg border border-zinc-800 object-cover max-h-64"
            />
            {post.imagePrompt && (
              <p className="text-xs text-muted-foreground mt-2 italic">
                Prompt: {post.imagePrompt}
              </p>
            )}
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
              Reject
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
              Approve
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
  const hasDrafts = reviewDrafts.length > 0;
  const hasPosts = suggestedPosts.length > 0;
  const hasAnyItems = hasDrafts || hasPosts;

  if (!hasAnyItems) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="size-20 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
          <CheckCircle2 className="size-10 text-green-500" />
        </div>
        <h3 className="text-xl font-semibold mb-2">No Pending Actions</h3>
        <p className="text-sm text-muted-foreground max-w-md">
          You're all caught up! The AI will generate new suggestions as new
          reviews come in or content opportunities are identified.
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
              Review Drafts ({reviewDrafts.length})
            </h3>
          </div>
          <div className="grid gap-4">
            {reviewDrafts.map((draft) => (
              <ReviewDraftCard
                key={draft.id}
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
        <div>
          <div className="flex items-center gap-2 mb-4">
            <FileText className="size-5 text-purple-500" />
            <h3 className="text-lg font-semibold">
              Suggested Posts ({suggestedPosts.length})
            </h3>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {suggestedPosts.map((post) => (
              <SuggestedPostCard
                key={post.id}
                post={post}
                onApprove={onApprovePost}
                onReject={onRejectPost}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
