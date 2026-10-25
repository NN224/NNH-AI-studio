"use client";

import type { JSX } from "react";
import { useReviewReplyDelete } from "./use-review-reply-delete";
import { ReviewCardCompact } from "./review-card-compact";
import { ReviewCardFull } from "./review-card-full";
import { DeleteReplyConfirmDialog } from "./delete-reply-confirm-dialog";
import type { ReviewCardReview } from "./review-card-helpers";

interface ReviewCardNewProps {
  review: ReviewCardReview;
  locationName?: string;
  selectable?: boolean;
  isSelected?: boolean;
  compact?: boolean; // Compact mode for list view
  repliesRemaining?: number; // AI reply drafts left this month (Infinity = unlimited)
  canDraftReplies?: boolean;
  onSelectionChange?: (selected: boolean) => void;
  onGenerateAIReply?: (review: ReviewCardReview) => void;
  onWriteReply?: (review: ReviewCardReview, initialText?: string) => void;
  onEditReply?: (review: ReviewCardReview) => void;
  onReplyDeleted?: (reviewId: string) => void;
}

export function ReviewCardNew({
  review,
  locationName,
  selectable = false,
  isSelected = false,
  compact = false,
  repliesRemaining = Infinity,
  canDraftReplies,
  onSelectionChange,
  onGenerateAIReply,
  onWriteReply,
  onEditReply,
  onReplyDeleted,
}: ReviewCardNewProps): JSX.Element {
  const {
    isDeletingReply,
    showDeleteConfirm,
    setShowDeleteConfirm,
    handleDeleteReply,
  } = useReviewReplyDelete({ reviewId: review.id, onReplyDeleted });

  const canDraft = canDraftReplies !== false;
  const canDraftAIReply = canDraft && repliesRemaining > 0;

  const initials = review.reviewerName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const hasReplyText = (review.reply ?? "").trim() !== "";
  const hasDraftReply = hasReplyText && !review.isReplied;
  const isUrgent =
    review.starRating <= 2 && !review.isReplied && !hasDraftReply;

  const handleCardClick = (): void => {
    if (selectable && onSelectionChange) {
      onSelectionChange(!isSelected);
    }
  };

  const deleteConfirmDialog = (
    <DeleteReplyConfirmDialog
      open={showDeleteConfirm}
      onOpenChange={setShowDeleteConfirm}
      isDeleting={isDeletingReply}
      onConfirm={handleDeleteReply}
    />
  );

  // ═══════════════════════════════════════════════════════
  // COMPACT MODE - Minimal design for list views
  // ═══════════════════════════════════════════════════════
  if (compact) {
    return (
      <>
        <ReviewCardCompact
          review={review}
          selectable={selectable}
          isSelected={isSelected}
          businessName={locationName}
          canDraftReplies={canDraftReplies}
          canDraftAIReply={canDraftAIReply}
          initials={initials}
          hasReplyText={hasReplyText}
          hasDraftReply={hasDraftReply}
          onSelectionChange={onSelectionChange}
          onGenerateAIReply={onGenerateAIReply}
          onWriteReply={onWriteReply}
          onEditReply={onEditReply}
          onCardClick={handleCardClick}
          onShowDeleteConfirm={() => setShowDeleteConfirm(true)}
        />
        {deleteConfirmDialog}
      </>
    );
  }

  // ═══════════════════════════════════════════════════════
  // FULL MODE - Card design with all details
  // ═══════════════════════════════════════════════════════
  return (
    <>
      <ReviewCardFull
        review={review}
        locationName={locationName}
        selectable={selectable}
        isSelected={isSelected}
        isUrgent={isUrgent}
        initials={initials}
        hasReplyText={hasReplyText}
        hasDraftReply={hasDraftReply}
        canDraftReplies={canDraftReplies}
        canDraftAIReply={canDraftAIReply}
        onSelectionChange={onSelectionChange}
        onGenerateAIReply={onGenerateAIReply}
        onWriteReply={onWriteReply}
        onEditReply={onEditReply}
        onCardClick={handleCardClick}
        onShowDeleteConfirm={() => setShowDeleteConfirm(true)}
      />
      {deleteConfirmDialog}
    </>
  );
}
