// components/chat/review-reply-card.tsx
"use client";

import { useState } from "react";
import { Check, X, Loader2, Sparkles } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { postReply } from "@/app/actions/reviews";
import { useServerAction } from "@/hooks/use-server-action";
import { cn } from "@/lib/utils";

interface ReviewReplyCardProps {
  data: {
    reviewId: string;
    draftText: string;
    rationale: string;
    status: string;
  };
  onApprove?: () => void;
  onReject?: () => void;
}

/**
 * Review Reply Card Component
 * Displays a draft reply from the AI Agent and allows user to approve/reject/edit it
 */
export function ReviewReplyCard({
  data,
  onApprove,
  onReject,
}: ReviewReplyCardProps) {
  const [replyText, setReplyText] = useState(data.draftText);
  const [isEditing, setIsEditing] = useState(false);

  const {
    execute: executePostReply,
    isPending: isSubmitting,
  } = useServerAction(postReply, {
    successMessage: "Reply posted successfully!",
    showErrorToast: true,
    onSuccess: () => {
      onApprove?.();
    },
  });

  const handleApprove = () => {
    executePostReply({
      reviewId: data.reviewId,
      replyText: replyText.trim(),
    });
  };

  const handleReject = () => {
    onReject?.();
  };

  return (
    <Card className="mt-4 border-primary/20 bg-primary/5">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold">AI Draft Reply</span>
            <Badge variant="outline" className="text-xs">
              Ready for Approval
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Draft Reply Text */}
        {isEditing ? (
          <Textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            className="min-h-[100px] resize-none"
            placeholder="Edit the reply..."
          />
        ) : (
          <div className="rounded-md bg-background p-3 border text-sm whitespace-pre-wrap">
            {replyText}
          </div>
        )}

        {/* Rationale (Why this reply fits Brand DNA) */}
        {data.rationale && (
          <div className="rounded-md bg-muted/50 p-3 border border-dashed">
            <p className="text-xs font-medium text-muted-foreground mb-1">
              Why this reply fits your Brand DNA:
            </p>
            <p className="text-xs text-muted-foreground">{data.rationale}</p>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-2 pt-3 border-t">
        <div className="flex items-center gap-2">
          {isEditing ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsEditing(false);
                setReplyText(data.draftText); // Reset to original
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(true)}
              disabled={isSubmitting}
            >
              Edit
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleReject}
            disabled={isSubmitting}
            className="gap-2"
          >
            <X className="h-4 w-4" />
            Reject
          </Button>
          <Button
            size="sm"
            onClick={handleApprove}
            disabled={isSubmitting || !replyText.trim()}
            className="gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Posting...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                Approve & Post
              </>
            )}
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

