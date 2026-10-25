"use client";

import { useState } from "react";
import type { JSX } from "react";
import {
  Star,
  Sparkles,
  Edit3,
  Check,
  ChevronDown,
  ChevronUp,
  Lock,
  Trash2,
} from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { ReviewCardComment } from "./review-card-comment";
import { ReadyReplyBlock } from "./ready-reply-block";
import {
  formatRelativeTime,
  type ReviewCardReview,
} from "./review-card-helpers";

interface ReviewCardCompactProps {
  review: ReviewCardReview;
  selectable: boolean;
  isSelected: boolean;
  businessName?: string;
  canDraftReplies?: boolean;
  canDraftAIReply: boolean;
  initials: string;
  hasReplyText: boolean;
  hasDraftReply: boolean;
  onSelectionChange?: (selected: boolean) => void;
  onGenerateAIReply?: (review: ReviewCardReview) => void;
  onWriteReply?: (review: ReviewCardReview, initialText?: string) => void;
  onEditReply?: (review: ReviewCardReview) => void;
  onCardClick: () => void;
  onShowDeleteConfirm: () => void;
}

// ═══════════════════════════════════════════════════════
// COMPACT MODE - Minimal design for list views
// ═══════════════════════════════════════════════════════
export function ReviewCardCompact({
  review,
  selectable,
  isSelected,
  businessName,
  canDraftReplies,
  canDraftAIReply,
  initials,
  hasReplyText,
  hasDraftReply,
  onSelectionChange,
  onGenerateAIReply,
  onWriteReply,
  onEditReply,
  onCardClick,
  onShowDeleteConfirm,
}: ReviewCardCompactProps): JSX.Element {
  const t = useTranslations("review_card");
  const tPlan = useTranslations("plan");
  const [showReply, setShowReply] = useState(false);

  return (
    <div
      className={cn(
        "flex items-start gap-3 transition-all",
        selectable && "cursor-pointer",
        isSelected && "bg-accent",
      )}
      onClick={selectable ? onCardClick : undefined}
    >
      {/* Selection Checkbox */}
      {selectable && (
        <div onClick={(e) => e.stopPropagation()} className="pt-0.5">
          <Checkbox
            checked={isSelected}
            onCheckedChange={(checked) =>
              onSelectionChange?.(checked as boolean)
            }
          />
        </div>
      )}

      {/* Avatar */}
      <Avatar className="h-9 w-9 flex-shrink-0">
        <AvatarImage
          src={review.reviewerPhotoUrl ?? undefined}
          alt={review.reviewerName}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <AvatarFallback className="bg-muted text-foreground text-xs font-semibold">
          {initials}
        </AvatarFallback>
      </Avatar>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {/* Header Row */}
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-ui-12 font-medium text-sm truncate">
              {review.reviewerName}
            </span>
            <div className="flex gap-0.5 flex-shrink-0">
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  className={cn(
                    "w-3 h-3",
                    i < review.starRating
                      ? "fill-warning-bg text-warning"
                      : "fill-ui-4 text-ui-4",
                  )}
                />
              ))}
            </div>
            <span className="text-ui-6 text-2xs flex-shrink-0">
              {formatRelativeTime(review.reviewDate, t)}
            </span>
          </div>

          {/* Status Badge */}
          {review.isReplied ? (
            <span className="flex items-center gap-0.5 text-success text-3xs flex-shrink-0">
              <Check className="w-2.5 h-2.5" />
              {t("replied")}
            </span>
          ) : hasDraftReply ? (
            <span className="px-1.5 py-0.5 bg-warning-bg/20 text-warning text-3xs font-medium rounded flex-shrink-0">
              {t("pending_approval")}
            </span>
          ) : (
            <span className="px-1.5 py-0.5 bg-danger-bg/20 text-danger text-3xs font-medium rounded flex-shrink-0">
              {t("needs_reply")}
            </span>
          )}
        </div>

        {/* Comment (truncated) */}
        <ReviewCardComment comment={review.comment} compact />

        {/* Collapsible Reply */}
        {hasReplyText && (
          <Button
            variant="ghost"
            size="auto"
            onClick={(e) => {
              e.stopPropagation();
              setShowReply(!showReply);
            }}
            className="mb-2 gap-1 text-2xs font-normal text-muted-foreground hover:text-foreground"
          >
            {showReply ? (
              <ChevronUp className="size-3" />
            ) : (
              <ChevronDown className="size-3" />
            )}
            {showReply ? t("hide_reply") : t("view_reply")}
          </Button>
        )}

        {showReply && hasReplyText && (
          <div className="bg-info-bg/10 border border-info-border/20 rounded-lg p-2 mb-2">
            <p dir="auto" className="text-ui-8 text-xs">
              {review.reply}
            </p>
          </div>
        )}

        {!review.isReplied && !hasReplyText && (
          <ReadyReplyBlock
            review={review}
            businessName={businessName}
            onUse={(r, text) => onWriteReply?.(r, text)}
          />
        )}

        {/* Action Buttons (compact) */}
        {review.isReplied ? (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                onEditReply?.(review);
              }}
              className="h-7 px-2.5 text-2xs"
            >
              <Edit3 className="w-3 h-3 me-1" />
              {t("edit_reply")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onShowDeleteConfirm();
              }}
              className="h-7 px-2 text-2xs text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="w-3 h-3 me-1" />
              {t("delete_reply")}
            </Button>
          </div>
        ) : hasDraftReply ? (
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              onEditReply?.(review);
            }}
            className="h-7 px-2.5 text-2xs border-warning-border/40 text-warning"
          >
            <Edit3 className="w-3 h-3 me-1" />
            {t("edit_draft")}
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            {canDraftAIReply ? (
              <Button
                size="sm"
                variant="default"
                onClick={(e) => {
                  e.stopPropagation();
                  onGenerateAIReply?.(review);
                }}
                className="h-7 px-2.5 text-2xs"
              >
                <Sparkles className="w-3 h-3 me-1" />
                {t("ai_reply")}
              </Button>
            ) : (
              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-2xs"
              >
                <Link
                  href="/pricing"
                  title={tPlan("upgrade_cta")}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Lock className="w-3 h-3 me-1" />
                  {canDraftReplies === false
                    ? tPlan("upgrade_required_title")
                    : tPlan("quota_exceeded_title")}
                </Link>
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onWriteReply?.(review);
              }}
              className="h-7 px-2.5 text-2xs"
            >
              {t("manual")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
