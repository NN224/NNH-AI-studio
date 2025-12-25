"use client";

import { useState } from "react";
import { Sparkles, Send, RefreshCw, X, PenLine } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StarRating } from "@/components/ui/star-rating";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { generateAIResponseAction } from "@/app/actions/ai-reply";
import { postReplyAction } from "@/app/actions/reviews";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface AIReplyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  review: {
    id: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  };
  locationName: string;
  onSuccess?: () => void;
}

export function AIReplyDialog({
  open,
  onOpenChange,
  review,
  locationName,
  onSuccess,
}: AIReplyDialogProps) {
  const [replyText, setReplyText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasGenerated, setHasGenerated] = useState(false);

  // Reset state when dialog opens/closes
  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset state when closing
      setReplyText("");
      setHasGenerated(false);
      setError(null);
    }
    onOpenChange(newOpen);
  };

  const handleGenerateAI = async () => {
    setError(null);
    setIsGenerating(true);

    try {
      const result = await generateAIResponseAction(
        review.reviewerName,
        review.comment,
        review.starRating,
        locationName
      );

      if (!result.success) {
        setError(result.error ?? "Failed to generate AI response");
        toast.error("Failed to generate AI reply");
      } else if (result.reply) {
        setReplyText(result.reply);
        setHasGenerated(true);
        toast.success("AI reply generated! You can edit it before sending.");
      }
    } catch (err) {
      setError("Failed to generate AI response. Please try again.");
      toast.error("An error occurred");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!replyText.trim()) {
      setError("Please enter a reply or generate one with AI.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const result = await postReplyAction(review.id, replyText);

      if (!result.success) {
        setError(result.error ?? "Failed to post reply");
        toast.error("Failed to post reply");
      } else {
        toast.success("Reply posted successfully!");
        handleOpenChange(false);
        onSuccess?.();
      }
    } catch (err) {
      setError("Failed to post reply. Please try again.");
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegenerate = () => {
    setReplyText("");
    setHasGenerated(false);
    setError(null);
    handleGenerateAI();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            AI-Powered Reply
          </DialogTitle>
          <DialogDescription>
            Generate a professional reply with AI, then edit and send
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Review Preview */}
          <div className="rounded-lg bg-muted/50 border p-4">
            <div className="flex items-start justify-between gap-4 mb-2">
              <div>
                <p className="font-semibold">{review.reviewerName}</p>
                <p className="text-xs text-muted-foreground">{locationName}</p>
              </div>
              <StarRating rating={review.starRating} size="sm" />
            </div>
            <p className="text-sm text-muted-foreground mt-2 line-clamp-3">
              {review.comment || "No comment provided"}
            </p>
          </div>

          {/* AI Status Badge */}
          {hasGenerated && (
            <div className="flex items-center gap-2">
              <Badge
                variant="secondary"
                className="bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
              >
                <Sparkles className="h-3 w-3 mr-1" />
                AI Generated
              </Badge>
              <span className="text-xs text-muted-foreground">
                You can edit this reply before sending
              </span>
            </div>
          )}

          {/* Reply Textarea */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="reply" className="text-sm font-medium">
                Your Reply
              </label>
              <div className="flex items-center gap-2">
                {!hasGenerated ? (
                  <Button
                    type="button"
                    onClick={handleGenerateAI}
                    disabled={isGenerating || isSubmitting}
                    className={cn(
                      "gap-2 bg-gradient-to-r from-purple-600 to-blue-600",
                      "hover:from-purple-700 hover:to-blue-700",
                      "text-white shadow-md"
                    )}
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        Generate with AI
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRegenerate}
                    disabled={isGenerating || isSubmitting}
                    className="gap-2"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regenerate
                  </Button>
                )}
              </div>
            </div>

            <Textarea
              id="reply"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Click 'Generate with AI' to create a professional reply, or write your own..."
              className="min-h-[150px] resize-none"
              maxLength={4096}
              disabled={isGenerating || isSubmitting}
            />

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{replyText.length}/4096 characters</span>
              {hasGenerated && (
                <span className="flex items-center gap-1">
                  <PenLine className="h-3 w-3" />
                  Editable
                </span>
              )}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* AI Loading Indicator */}
          {isGenerating && (
            <div className="rounded-lg border bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20 p-4">
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  <div
                    className="h-2 w-2 rounded-full bg-purple-600 animate-pulse"
                    style={{ animationDelay: "0ms" }}
                  />
                  <div
                    className="h-2 w-2 rounded-full bg-purple-600 animate-pulse"
                    style={{ animationDelay: "150ms" }}
                  />
                  <div
                    className="h-2 w-2 rounded-full bg-purple-600 animate-pulse"
                    style={{ animationDelay: "300ms" }}
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  AI is crafting a professional response...
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting || isGenerating}
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || isGenerating || !replyText.trim()}
            className="gap-2"
          >
            {isSubmitting ? (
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
  );
}
