"use client";

import React from "react";
import {
  Star,
  Sparkles,
  PenLine,
  Edit3,
  Check,
  ChevronDown,
  ChevronUp,
  Lock,
  Trash2,
} from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteReviewReplyAction } from "@/app/actions/reviews";
import { cn } from "@/lib/utils";

interface ReviewCardNewProps {
  review: {
    id: string;
    locationId: string;
    reviewerName: string;
    reviewerPhotoUrl: string | null;
    starRating: number;
    comment: string | null;
    reply: string | null;
    isReplied: boolean;
    reviewDate: Date;
  };
  locationName?: string;
  selectable?: boolean;
  isSelected?: boolean;
  compact?: boolean; // Compact mode for list view
  repliesRemaining?: number; // AI reply drafts left this month (Infinity = unlimited)
  canDraftReplies?: boolean;
  onSelectionChange?: (selected: boolean) => void;
  onGenerateAIReply?: (review: ReviewCardNewProps["review"]) => void;
  onWriteReply?: (review: ReviewCardNewProps["review"]) => void;
  onEditReply?: (review: ReviewCardNewProps["review"]) => void;
  onReplyDeleted?: (reviewId: string) => void;
}

type ReviewCardTranslations = ReturnType<typeof useTranslations<"review_card">>;

// Format relative time
function formatRelativeTime(
  date: Date | null | undefined,
  t: ReviewCardTranslations,
): string {
  // Handle invalid dates
  if (date === null || date === undefined) return "";

  const now = new Date();
  const reviewDate = new Date(date);

  // Check if date is valid
  if (Number.isNaN(reviewDate.getTime())) return "";

  const diffInMs = now.getTime() - reviewDate.getTime();
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInMinutes < 1) return t("just_now");
  if (diffInMinutes < 60) return t("minutes_ago", { count: diffInMinutes });
  if (diffInHours < 24) return t("hours_ago", { count: diffInHours });
  if (diffInDays === 1) return t("yesterday");
  if (diffInDays < 7) return t("days_ago", { count: diffInDays });
  if (diffInDays < 30) {
    return t("weeks_ago", { count: Math.floor(diffInDays / 7) });
  }
  if (diffInDays < 365) {
    return t("months_ago", { count: Math.floor(diffInDays / 30) });
  }
  return t("years_ago", { count: Math.floor(diffInDays / 365) });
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
}: ReviewCardNewProps): React.JSX.Element {
  const t = useTranslations("review_card");
  const tPlan = useTranslations("plan");
  const [showReply, setShowReply] = useState(false);
  const [isDeletingReply, setIsDeletingReply] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const canDraft = canDraftReplies !== false;
  const canDraftAIReply = canDraft && repliesRemaining > 0;

  const handleDeleteReply = async (
    e?: React.MouseEvent,
  ): Promise<void> => {
    e?.preventDefault();
    setIsDeletingReply(true);
    try {
      const result = await deleteReviewReplyAction({ reviewId: review.id });
      if (result.success) {
        toast.success(t("delete_reply_success"));
        setShowDeleteConfirm(false);
        onReplyDeleted?.(review.id);
      } else {
        toast.error(result.error ?? t("delete_reply_error"));
      }
    } catch {
      toast.error(t("delete_reply_error"));
    } finally {
      setIsDeletingReply(false);
    }
  };

  const deleteConfirmDialog = (
    <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("delete_reply_confirm_title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("delete_reply_confirm_desc")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeletingReply}>
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isDeletingReply}
            onClick={handleDeleteReply}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeletingReply ? t("deleting") : t("delete_reply")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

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

  // ═══════════════════════════════════════════════════════
  // COMPACT MODE - Minimal design for list views
  // ═══════════════════════════════════════════════════════
  if (compact) {
    return (
      <>
        <div
          className={cn(
            "flex items-start gap-3 transition-all",
            selectable && "cursor-pointer",
            isSelected && "bg-primary/5",
          )}
          onClick={selectable ? handleCardClick : undefined}
        >
          {/* Selection Checkbox */}
          {selectable && (
            <div onClick={(e) => e.stopPropagation()} className="pt-0.5">
              <Checkbox
                checked={isSelected}
                onCheckedChange={(checked) =>
                  onSelectionChange?.(checked as boolean)
                }
                className={cn(
                  "h-4 w-4 border-2",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-zinc-600 bg-zinc-900",
                )}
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
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* Header Row */}
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-white font-medium text-sm truncate">
                  {review.reviewerName}
                </span>
                <div className="flex gap-0.5 flex-shrink-0">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        "w-3 h-3",
                        i < review.starRating
                          ? "fill-amber-400 text-amber-400"
                          : "fill-zinc-700 text-zinc-700",
                      )}
                    />
                  ))}
                </div>
                <span className="text-zinc-500 text-[10px] flex-shrink-0">
                  {formatRelativeTime(review.reviewDate, t)}
                </span>
              </div>

              {/* Status Badge */}
              {review.isReplied ? (
                <span className="flex items-center gap-0.5 text-emerald-400 text-[9px] flex-shrink-0">
                  <Check className="w-2.5 h-2.5" />
                  {t("replied")}
                </span>
              ) : hasDraftReply ? (
                <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-400 text-[9px] font-medium rounded flex-shrink-0">
                  {t("pending_approval")}
                </span>
              ) : (
                <span className="px-1.5 py-0.5 bg-red-500/20 text-red-400 text-[9px] font-medium rounded flex-shrink-0">
                  {t("needs_reply")}
                </span>
              )}
            </div>

            {/* Comment (truncated) */}
            <p className="text-zinc-300 text-xs line-clamp-2 mb-2">
              {review.comment ?? t("no_comment")}
            </p>

            {/* Collapsible Reply */}
            {hasReplyText && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowReply(!showReply);
                }}
                className="flex items-center gap-1 text-zinc-500 text-[10px] hover:text-zinc-300 transition-colors mb-2"
              >
                {showReply ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
                {showReply ? t("hide_reply") : t("view_reply")}
              </button>
            )}

            {showReply && hasReplyText && (
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-2 mb-2">
                <p className="text-zinc-300 text-xs">{review.reply}</p>
              </div>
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
                  className="h-7 px-2.5 text-[10px] border-white/10 text-zinc-300"
                >
                  <Edit3 className="w-3 h-3 me-1" />
                  {t("edit_reply")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDeleteConfirm(true);
                  }}
                  className="h-7 px-2 text-[10px] text-muted-foreground hover:text-destructive"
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
                className="h-7 px-2.5 text-[10px] border-amber-500/40 text-amber-300"
              >
                <Edit3 className="w-3 h-3 me-1" />
                {t("edit_draft")}
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                {canDraftAIReply ? (
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onGenerateAIReply?.(review);
                    }}
                    className="h-7 px-2.5 text-[10px] bg-primary hover:bg-primary/80 text-white"
                  >
                    <Sparkles className="w-3 h-3 me-1" />
                    {t("ai_reply")}
                  </Button>
                ) : (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-[10px] border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/10 text-purple-600 dark:text-purple-400"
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
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    onWriteReply?.(review);
                  }}
                  className="h-7 px-2.5 text-[10px] border-white/10 text-zinc-300"
                >
                  {t("manual")}
                </Button>
              </div>
            )}
          </div>
        </div>
        {deleteConfirmDialog}
      </>
    );
  }

  // ═══════════════════════════════════════════════════════
  // FULL MODE - Card design with all details
  // ═══════════════════════════════════════════════════════
  return (
    <>
      <Card
        className={cn(
          "relative transition-all",
          isUrgent && "border-red-500/30",
          selectable && "cursor-pointer hover:border-primary/50",
          isSelected && "border-primary bg-primary/5 ring-1 ring-primary/30",
        )}
        onClick={selectable ? handleCardClick : undefined}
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
                className={cn(
                  "h-5 w-5 border-2",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-zinc-600 bg-zinc-900",
                )}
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
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500"></span>
              </span>
              {t("urgent")}
            </Badge>
          )}

          {/* Header: Avatar, Name, Stars, Time */}
          <div
            className={cn("flex items-start gap-3 mb-3", selectable && "ms-7")}
          >
            <Avatar className="h-10 w-10 sm:h-12 sm:w-12">
              <AvatarImage
                src={review.reviewerPhotoUrl ?? undefined}
                alt={review.reviewerName}
                onError={(e) => {
                  // Hide image on error, fallback will show
                  e.currentTarget.style.display = "none";
                }}
              />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-sm sm:text-base truncate">
                    {review.reviewerName}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatRelativeTime(review.reviewDate, t)}
                  </p>
                </div>

                {/* Star Rating */}
                <div className="flex items-center gap-0.5 shrink-0">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        "h-4 w-4",
                        i < review.starRating
                          ? "fill-yellow-400 text-yellow-400"
                          : "fill-muted text-muted",
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Comment Text */}
          <div className="mb-4">
            {review.comment !== null && review.comment !== "" ? (
              <p className="text-sm leading-relaxed text-foreground">
                {review.comment}
              </p>
            ) : (
              <p className="text-sm italic text-muted-foreground">
                {t("no_comment")}
              </p>
            )}
          </div>

          {/* Existing Reply Display */}
          {hasReplyText && (
            <div className="mb-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/30 p-3">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">
                {hasDraftReply ? t("draft_reply") : t("your_reply")}
              </p>
              <p className="text-sm text-foreground">{review.reply}</p>
            </div>
          )}

          {/* Location Name (if provided) */}
          {(locationName ?? "") !== "" && (
            <div className="text-xs text-muted-foreground mb-3">
              📍 {locationName}
            </div>
          )}

          {/* Action Buttons */}
          {review.isReplied ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                <div className="h-2 w-2 rounded-full bg-green-600 dark:bg-green-400"></div>
                <span className="text-sm font-medium">{t("replied")}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => onEditReply?.(review)}
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {t("edit_reply")}
                </Button>
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDeleteConfirm(true);
                  }}
                  variant="ghost"
                  size="sm"
                  className="gap-2 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t("delete_reply")}
                </Button>
              </div>
            </div>
          ) : hasDraftReply ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-400"></div>
                <span className="text-sm font-medium">
                  {t("pending_approval")}
                </span>
              </div>
              <Button
                onClick={() => onEditReply?.(review)}
                variant="outline"
                size="sm"
                className="gap-2 border-amber-500/40 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
              >
                <Edit3 className="h-3.5 w-3.5" />
                {t("edit_draft")}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2">
              {canDraftAIReply ? (
                <Button
                  onClick={() => onGenerateAIReply?.(review)}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-md hover:shadow-lg transition-all gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  {t("generate_ai_reply")}
                </Button>
              ) : (
                <Button
                  asChild
                  variant="outline"
                  className="flex-1 gap-2 border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/10 text-purple-600 dark:text-purple-400"
                >
                  <Link href="/pricing" title={tPlan("upgrade_cta")}>
                    <Lock className="h-4 w-4" />
                    {canDraftReplies === false
                      ? tPlan("upgrade_required_title")
                      : tPlan("quota_exceeded_title")}
                  </Link>
                </Button>
              )}
              <Button
                onClick={() => onWriteReply?.(review)}
                variant="outline"
                className="flex-1 gap-2"
              >
                <PenLine className="h-4 w-4" />
                {t("write_reply")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      {deleteConfirmDialog}
    </>
  );
}
