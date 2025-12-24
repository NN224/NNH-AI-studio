"use client";

import { useState } from "react";
import {
  RefreshCw,
  Send,
  MessageCircle,
  Wand2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cva } from "class-variance-authority";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "@/components/ui/star-rating";
import { replyToReviewAction } from "@/app/actions/reviews";
import { generateAIResponseAction } from "@/app/actions/ai-reply";

interface ReviewCardProps {
  review: {
    id: string;
    googleReviewId: string;
    reviewerName: string;
    reviewerPhotoUrl: string | null;
    starRating: number;
    comment: string | null;
    reply: string | null;
    isReplied: boolean | null;
    reviewDate: Date;
    locationId: string;
    locationName: string;
  };
  onReplySuccess?: () => void;
}

// Card border variants based on rating
const cardVariants = cva("overflow-hidden transition-all", {
  variants: {
    rating: {
      1: "border-l-4 border-l-red-500",
      2: "border-l-4 border-l-orange-500",
      3: "border-l-4 border-l-yellow-500",
      4: "border-l-4 border-l-lime-500",
      5: "border-l-4 border-l-green-500",
    },
  },
  defaultVariants: {
    rating: 3,
  },
});

// Format relative time
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const reviewDate = new Date(date);
  const diffInMs = now.getTime() - reviewDate.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInDays === 0) return "Today";
  if (diffInDays === 1) return "Yesterday";
  if (diffInDays < 7) return `${diffInDays} days ago`;
  if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
  if (diffInDays < 365) return `${Math.floor(diffInDays / 30)} months ago`;
  return `${Math.floor(diffInDays / 365)} years ago`;
}

const COMMENT_TRUNCATE_LENGTH = 200;

export function ReviewCard({ review, onReplySuccess }: ReviewCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const initials = review.reviewerName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const shouldTruncate =
    review.comment && review.comment.length > COMMENT_TRUNCATE_LENGTH;
  const displayComment =
    shouldTruncate && !isExpanded
      ? `${review.comment?.slice(0, COMMENT_TRUNCATE_LENGTH)}...`
      : review.comment;

  const handleOpenReplyDialog = () => {
    setReplyText(review.reply ?? "");
    setReplyError(null);
    setReplyDialogOpen(true);
  };

  const handleGenerateAIReply = async () => {
    setReplyError(null);
    setIsGeneratingAI(true);

    try {
      const result = await generateAIResponseAction(
        review.reviewerName,
        review.comment,
        review.starRating,
        review.locationName
      );

      if (!result.success) {
        setReplyError(result.error ?? "Failed to generate AI response");
      } else if (result.reply) {
        setReplyText(result.reply);
      }
    } catch {
      setReplyError("Failed to generate AI response. Please try again.");
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleSubmitReply = async () => {
    if (!replyText.trim()) {
      setReplyError("Please enter a reply.");
      return;
    }

    setReplyError(null);
    setIsReplying(true);

    try {
      const result = await replyToReviewAction(review.id, replyText);

      if (!result.success) {
        setReplyError(result.error ?? "Failed to post reply");
      } else {
        toast.success("Reply posted successfully!");
        setReplyDialogOpen(false);
        onReplySuccess?.();
      }
    } catch {
      setReplyError("Failed to post reply. Please try again.");
    } finally {
      setIsReplying(false);
    }
  };

  return (
    <>
      <Card
        className={cardVariants({
          rating: review.starRating as 1 | 2 | 3 | 4 | 5,
        })}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage
                  src={review.reviewerPhotoUrl ?? undefined}
                  alt={review.reviewerName}
                />
                <AvatarFallback className="bg-muted text-muted-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{review.reviewerName}</p>
                <p className="text-xs text-muted-foreground">
                  {formatRelativeTime(review.reviewDate)}
                </p>
              </div>
            </div>
            <StarRating rating={review.starRating} size="sm" />
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Location Badge */}
          <p className="text-xs text-muted-foreground">{review.locationName}</p>

          {/* Review Comment */}
          {review.comment ? (
            <div>
              <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                {displayComment}
              </p>
              {shouldTruncate && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="mt-1 h-auto p-0 text-xs text-muted-foreground hover:text-foreground"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="mr-1 h-3 w-3" />
                      Show less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="mr-1 h-3 w-3" />
                      Show more
                    </>
                  )}
                </Button>
              )}
            </div>
          ) : (
            <p className="text-sm italic text-muted-foreground">
              No comment provided
            </p>
          )}

          {/* Existing Reply (Read-only) */}
          {review.reply && (
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="mb-2 flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground">
                  Your Reply
                </span>
              </div>
              <p className="text-sm text-foreground">{review.reply}</p>
            </div>
          )}
        </CardContent>

        <CardFooter className="border-t pt-4">
          {review.isReplied ? (
            <span className="text-xs text-green-600 dark:text-green-400">
              ✓ Replied
            </span>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenReplyDialog}
              className="gap-2"
            >
              <Send className="h-4 w-4" />
              Reply
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Reply Dialog */}
      <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reply to Review</DialogTitle>
            <DialogDescription>
              Responding to {review.reviewerName}&apos;s{" "}
              {review.starRating}-star review
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Original Review Preview */}
            <div className="rounded-lg bg-muted/50 p-3">
              <div className="mb-2 flex items-center gap-2">
                <StarRating rating={review.starRating} size="sm" />
              </div>
              <p className="text-sm text-muted-foreground line-clamp-3">
                {review.comment || "No comment"}
              </p>
            </div>

            {/* Reply Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="reply" className="text-sm font-medium">
                  Your Reply
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleGenerateAIReply}
                  disabled={isGeneratingAI || isReplying}
                  className="gap-2"
                >
                  {isGeneratingAI ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-3.5 w-3.5" />
                      AI Suggest
                    </>
                  )}
                </Button>
              </div>
              <Textarea
                id="reply"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write your response or use AI to generate one..."
                className="min-h-[120px] resize-none"
                maxLength={4096}
              />
              <p className="text-xs text-muted-foreground">
                {replyText.length}/4096 characters
              </p>
            </div>

            {/* Reply Error */}
            {replyError && (
              <p className="text-sm text-destructive">{replyError}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReplyDialogOpen(false)}
              disabled={isReplying}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitReply}
              disabled={isReplying || !replyText.trim()}
              className="gap-2"
            >
              {isReplying ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Posting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Post Reply
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
