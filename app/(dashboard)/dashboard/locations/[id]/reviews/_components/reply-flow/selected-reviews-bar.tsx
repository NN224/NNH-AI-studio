"use client";

import React from "react";
import { X, Star, MessageSquare } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { SelectedReview } from "@/lib/types/reviews";

interface SelectedReviewsBarProps {
  selectedReviews: SelectedReview[];
  onRemove: (reviewId: string) => void;
  onClearAll: () => void;
  className?: string;
}

export function SelectedReviewsBar({
  selectedReviews,
  onRemove,
  onClearAll,
  className,
}: SelectedReviewsBarProps): React.JSX.Element | null {
  const t = useTranslations("selected_reviews");
  if (selectedReviews.length === 0) return null;

  return (
    <div
      className={cn(
        "flex items-center gap-2 p-2 bg-ui-2/50 border border-border rounded-lg",
        className,
      )}
    >
      <div className="flex items-center gap-1 text-xs text-ui-7 shrink-0">
        <MessageSquare className="w-3.5 h-3.5" />
        <span>{t("n_selected", { count: selectedReviews.length })}</span>
      </div>

      <div className="flex-1 flex flex-wrap gap-1.5 overflow-x-auto">
        {selectedReviews.map((review) => (
          <div
            key={review.id}
            className={cn(
              "flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs",
              "bg-ui-3 border border-ui-12/10",
              review.starRating <= 3 &&
                "border-danger-border/30 bg-danger-bg/10",
              review.starRating >= 4 &&
                "border-success-border/30 bg-success-bg/10",
            )}
          >
            {/* Stars indicator */}
            <div className="flex items-center gap-0.5">
              {Array.from({ length: review.starRating }, (_, i) => (
                <Star
                  key={i}
                  className="w-2.5 h-2.5 fill-warning-bg text-warning"
                />
              ))}
            </div>

            {/* Reviewer name (truncated) */}
            <span className="text-ui-12 font-medium truncate max-w-[80px]">
              {review.reviewerName.split(" ")[0]}
            </span>

            {/* Remove button */}
            <Button
              variant="ghost"
              size="auto"
              onClick={() => void onRemove(review.id)}
              aria-label={review.reviewerName}
              className="rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
            </Button>
          </div>
        ))}
      </div>

      {selectedReviews.length > 1 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearAll}
          className="text-xs text-ui-7 hover:text-ui-12 shrink-0"
        >
          {t("clear_all")}
        </Button>
      )}
    </div>
  );
}
