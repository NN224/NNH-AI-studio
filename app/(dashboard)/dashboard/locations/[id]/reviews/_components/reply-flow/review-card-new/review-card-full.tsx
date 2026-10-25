"use client";

import type { JSX } from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { ReviewCardHeader } from "./review-card-header";
import { ReviewCardComment } from "./review-card-comment";
import { ReviewReplyDisplay } from "./review-reply-display";
import { ReadyReplyBlock } from "./ready-reply-block";
import { ReviewCardActions } from "./review-card-actions";
import type { ReviewCardReview } from "./review-card-helpers";

interface ReviewCardFullProps {
  review: ReviewCardReview;
  locationName?: string;
  selectable: boolean;
  isSelected: boolean;
  isUrgent: boolean;
  initials: string;
  hasReplyText: boolean;
  hasDraftReply: boolean;
  canDraftReplies?: boolean;
  canDraftAIReply: boolean;
  onSelectionChange?: (selected: boolean) => void;
  onGenerateAIReply?: (review: ReviewCardReview) => void;
  onWriteReply?: (review: ReviewCardReview, initialText?: string) => void;
  onEditReply?: (review: ReviewCardReview) => void;
  onCardClick: () => void;
  onShowDeleteConfirm: () => void;
}

// ═══════════════════════════════════════════════════════
// FULL MODE - Card design with all details
// ═══════════════════════════════════════════════════════
export function ReviewCardFull({
  review,
  locationName,
  selectable,
  isSelected,
  isUrgent,
  initials,
  hasReplyText,
  hasDraftReply,
  canDraftReplies,
  canDraftAIReply,
  onSelectionChange,
  onGenerateAIReply,
  onWriteReply,
  onEditReply,
  onCardClick,
  onShowDeleteConfirm,
}: ReviewCardFullProps): JSX.Element {
  const t = useTranslations("review_card");

  return (
    <Card
      className={cn(
        "relative transition-all",
        isUrgent && "border-danger-border/30",
        selectable && "cursor-pointer",
        isSelected && "ring-2 ring-ring",
      )}
      onClick={selectable ? onCardClick : undefined}
    >
      <CardContent className="p-4 sm:p-6">
        {/* Selection Checkbox */}
        {selectable && (
          <div
            className="absolute top-3 start-3 z-10"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) =>
                onSelectionChange?.(checked as boolean)
              }
              className="h-5 w-5"
            />
          </div>
        )}

        {/* Urgent Badge */}
        {isUrgent && !selectable && (
          <Badge
            variant="destructive"
            className="absolute top-3 end-3 gap-1 text-xs font-semibold"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger-bg opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-danger-bg"></span>
            </span>
            {t("urgent")}
          </Badge>
        )}

        {/* Header: Avatar, Name, Stars, Time */}
        <div
          className={cn("flex items-start gap-3 mb-3", selectable && "ms-7")}
        >
          <ReviewCardHeader review={review} initials={initials} />
        </div>

        {/* Comment Text */}
        <ReviewCardComment comment={review.comment} />

        {/* Existing Reply Display */}
        {hasReplyText && (
          <ReviewReplyDisplay reply={review.reply} isDraft={hasDraftReply} />
        )}

        {/* Location Name (if provided) */}
        {(locationName ?? "") !== "" && (
          <div className="text-xs text-muted-foreground mb-3">
            📍 {locationName}
          </div>
        )}

        {!review.isReplied && !hasReplyText && (
          <ReadyReplyBlock
            review={review}
            businessName={locationName}
            onUse={(r, text) => onWriteReply?.(r, text)}
          />
        )}

        {/* Action Buttons */}
        <ReviewCardActions
          review={review}
          hasDraftReply={hasDraftReply}
          canDraftReplies={canDraftReplies}
          canDraftAIReply={canDraftAIReply}
          onGenerateAIReply={onGenerateAIReply}
          onWriteReply={onWriteReply}
          onEditReply={onEditReply}
          onShowDeleteConfirm={onShowDeleteConfirm}
        />
      </CardContent>
    </Card>
  );
}
