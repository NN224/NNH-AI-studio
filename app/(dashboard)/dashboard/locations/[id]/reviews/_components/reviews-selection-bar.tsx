"use client";

import React from "react";
import { Loader2, Send, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { SelectedReviewsBar } from "@/components/reviews/selected-reviews-bar";
import type { SelectedReview } from "@/lib/types/reviews";

interface ReviewsSelectionBarProps {
  selectedReviews: SelectedReview[];
  onDeselectReview: (id: string) => void;
  onClearAll: () => void;
  visibleUnrepliedCount: number;
  onSelectVisibleUnreplied: () => void;
  onSelectAllWithDrafts: () => void;
  canDraftReplies: boolean;
  repliesRemaining: number;
  isGoogleExpired: boolean;
  onBatchGenerateReplies: () => void;
  isBatchGenerating: boolean;
  selectedDraftCount: number;
  onOpenPublishConfirm: () => void;
  isBatchPublishing: boolean;
}

export function ReviewsSelectionBar({
  selectedReviews,
  onDeselectReview,
  onClearAll,
  visibleUnrepliedCount,
  onSelectVisibleUnreplied,
  onSelectAllWithDrafts,
  canDraftReplies,
  repliesRemaining,
  isGoogleExpired,
  onBatchGenerateReplies,
  isBatchGenerating,
  selectedDraftCount,
  onOpenPublishConfirm,
  isBatchPublishing,
}: ReviewsSelectionBarProps): React.JSX.Element {
  const t = useTranslations("reviews_page");

  const unrepliedCount = selectedReviews.filter(
    (r) => !r.isReplied && !r.hasDraft,
  ).length;

  const isQuotaExhausted =
    Number.isFinite(repliesRemaining) && repliesRemaining <= 0;
  const isDraftingDisabled =
    !canDraftReplies ||
    isQuotaExhausted ||
    isGoogleExpired ||
    isBatchGenerating ||
    isBatchPublishing ||
    unrepliedCount === 0;

  const isPublishDisabled =
    isGoogleExpired ||
    isBatchPublishing ||
    isBatchGenerating ||
    selectedDraftCount === 0;

  return (
    <div className="px-4 py-3 border-b border-border bg-primary/5">
      {selectedReviews.length > 0 ? (
        <SelectedReviewsBar
          selectedReviews={selectedReviews}
          onRemove={onDeselectReview}
          onClearAll={onClearAll}
        />
      ) : (
        <p className="text-xs text-zinc-400">
          {t("click_reviews_to_select")}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 mt-2.5">
        <Button
          size="sm"
          variant="outline"
          className="text-xs border-border text-zinc-300 hover:bg-zinc-800"
          onClick={onSelectVisibleUnreplied}
        >
          {t("select_visible_unreplied", { count: visibleUnrepliedCount })}
        </Button>

        <Button
          size="sm"
          variant="outline"
          className="text-xs border-border text-zinc-300 hover:bg-zinc-800"
          onClick={onSelectAllWithDrafts}
        >
          {t("select_all_with_drafts")}
        </Button>

        {selectedReviews.length > 0 && (
          <Button
            size="sm"
            className="text-xs bg-primary text-black hover:bg-primary/90 gap-1.5"
            onClick={onBatchGenerateReplies}
            disabled={isDraftingDisabled}
          >
            {isBatchGenerating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t("generating")}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {unrepliedCount > 0
                    ? t("generate_replies_count", { count: unrepliedCount })
                    : t("generate_replies_all")}
                </span>
              </>
            )}
          </Button>
        )}

        {selectedDraftCount > 0 && (
          <Button
            size="sm"
            className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium gap-1.5"
            onClick={onOpenPublishConfirm}
            disabled={isPublishDisabled}
          >
            {isBatchPublishing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t("cancel")}</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>
                  {t("publish_n_drafts", {
                    count: selectedDraftCount,
                  })}
                </span>
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
