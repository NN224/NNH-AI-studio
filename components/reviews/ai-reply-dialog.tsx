"use client";

import React from "react";
import { useState, useEffect } from "react";
import { Sparkles, Send, RefreshCw, X, PenLine, FileText } from "lucide-react";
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
import { generateAIResponse } from "@/app/actions/ai-reply";
import { postReply } from "@/app/actions/reviews";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { TemplateSelector } from "./template-selector";
import { TemplateManagerDialog } from "./template-manager-dialog";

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
  locationId: string;
  existingReply?: string | null;
  onSuccess?: () => void;
}

export function AIReplyDialog({
  open,
  onOpenChange,
  review,
  locationName,
  locationId,
  existingReply,
  onSuccess,
}: AIReplyDialogProps): React.JSX.Element {
  const [replyText, setReplyText] = useState(existingReply ?? "");
  const [hasGenerated, setHasGenerated] = useState(false);
  const [usedTemplate, setUsedTemplate] = useState(false);
  const [showTemplateManager, setShowTemplateManager] = useState(false);
  const isEditing = Boolean(existingReply);

  // Sync replyText when existingReply changes (e.g., editing a different review)
  useEffect(() => {
    if (open) {
      setReplyText(existingReply ?? "");
      setHasGenerated(false);
      setUsedTemplate(false);
    }
  }, [open, existingReply]);

  // Handle template selection
  const handleTemplateSelect = (content: string): void => {
    setReplyText(content);
    setUsedTemplate(true);
    setHasGenerated(false);
    toast.success("Template applied! You can edit before sending.");
  };

  // ✅ NEW: Use Safe Action hook for AI generation
  const {
    execute: executeGenerate,
    isPending: isGenerating,
    error: generateError,
  } = useServerAction(generateAIResponse, {
    showSuccessToast: false,
    showErrorToast: false, // We handle errors manually for better UX
    onSuccess: (data) => {
      if ((data?.reply ?? "") !== "") {
        setReplyText(data.reply ?? "");
        setHasGenerated(true);
        toast.success("AI reply generated! You can edit it before sending.");
      }
    },
    onError: () => {
      toast.error("Failed to generate AI reply");
    },
  });

  // ✅ NEW: Use Safe Action hook for posting reply
  const { execute: executePostReply, isPending: isSubmitting } =
    useServerAction(postReply, {
      successMessage: "Reply posted successfully!",
      showErrorToast: true,
      onSuccess: () => {
        handleOpenChange(false);
        onSuccess?.();
      },
    });

  // Reset state when dialog opens/closes
  const handleOpenChange = (newOpen: boolean): void => {
    if (!newOpen) {
      // Reset state when closing
      setReplyText(existingReply ?? "");
      setHasGenerated(false);
    }
    onOpenChange(newOpen);
  };

  const handleGenerateAI = async (): Promise<void> => {
    await executeGenerate({
      locationId: locationId, // 👈 3. مرره للسيرفر (بدونه لن يعمل الـ DNA)
      reviewerName: review.reviewerName,
      comment: review.comment,
      rating: review.starRating,
      businessName: locationName,
    });
  };

  const handleSubmit = async (): Promise<void> => {
    if (!replyText.trim()) {
      toast.error("Please enter a reply or generate one with AI.");
      return;
    }

    await executePostReply({
      reviewId: review.id,
      replyText: replyText.trim(),
    });
  };

  const handleRegenerate = (): void => {
    setReplyText("");
    setHasGenerated(false);
    void handleGenerateAI();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            {isEditing ? "Edit Reply" : "AI-Powered Reply"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Edit your existing reply or regenerate with AI"
              : "Generate a professional reply with AI, then edit and send"}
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
              {review.comment ?? "No comment provided"}
            </p>
          </div>

          {/* Status Badge */}
          {(hasGenerated || usedTemplate) && (
            <div className="flex items-center gap-2">
              <Badge
                variant="secondary"
                className={cn(
                  hasGenerated
                    ? "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                    : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
                )}
              >
                {hasGenerated ? (
                  <>
                    <Sparkles className="h-3 w-3 mr-1" />
                    AI Generated
                  </>
                ) : (
                  <>
                    <FileText className="h-3 w-3 mr-1" />
                    Template Applied
                  </>
                )}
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
                <TemplateSelector
                  locationId={locationId}
                  rating={review.starRating}
                  reviewerName={review.reviewerName}
                  businessName={locationName}
                  onSelectTemplate={handleTemplateSelect}
                  onManageTemplates={() => setShowTemplateManager(true)}
                  disabled={isGenerating || isSubmitting}
                />
                {!hasGenerated && !usedTemplate ? (
                  <Button
                    type="button"
                    onClick={() => void handleGenerateAI()}
                    disabled={isSubmitting}
                    isLoading={isGenerating}
                    loadingText="Generating..."
                    className={cn(
                      "gap-2 bg-gradient-to-r from-purple-600 to-blue-600",
                      "hover:from-purple-700 hover:to-blue-700",
                      "text-white shadow-md",
                    )}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Generate with AI
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleRegenerate()}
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
              className="min-h-[150px] resize-none bg-zinc-900/50 border-white/10 text-white placeholder:text-zinc-500"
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

          {/* Error Message with Retry */}
          {(generateError ?? "") !== "" && (
            <Alert variant="destructive">
              <AlertDescription className="flex items-center justify-between">
                <span>{generateError}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleGenerateAI()}
                  disabled={isGenerating}
                  className="ml-2 border-red-300 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950"
                >
                  <RefreshCw
                    className={cn(
                      "h-3 w-3 mr-1",
                      isGenerating && "animate-spin",
                    )}
                  />
                  Retry
                </Button>
              </AlertDescription>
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
            onClick={() => void handleOpenChange(false)}
            disabled={isSubmitting || isGenerating}
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button
            onClick={() => void handleSubmit()}
            disabled={isGenerating || !replyText.trim()}
            isLoading={isSubmitting}
            loadingText={isEditing ? "Updating..." : "Posting..."}
            className="gap-2"
          >
            <Send className="h-4 w-4" />
            {isEditing ? "Update Reply" : "Post Reply"}
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Template Manager Dialog */}
      <TemplateManagerDialog
        open={showTemplateManager}
        onOpenChange={setShowTemplateManager}
        locationId={locationId}
      />
    </Dialog>
  );
}
