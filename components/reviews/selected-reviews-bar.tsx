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
        "flex items-center gap-2 p-2 bg-zinc-900/50 border border-orange-500 rounded-xl",
        className,
      )}
    >
      <div className="flex items-center gap-1 text-xs text-zinc-400 shrink-0">
        <MessageSquare className="w-3.5 h-3.5" />
        <span>{t("n_selected", { count: selectedReviews.length })}</span>
      </div>

      <div className="flex-1 flex flex-wrap gap-1.5 overflow-x-auto">
        {selectedReviews.map((review) => (
          <div
            key={review.id}
            className={cn(
              "flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs",
              "bg-zinc-800 border border-white/10",
              review.starRating <= 3 && "border-red-500/30 bg-red-500/10",
              review.starRating >= 4 &&
                "border-emerald-500/30 bg-emerald-500/10",
            )}
          >
            {/* Stars indicator */}
            <div className="flex items-center gap-0.5">
              {Array.from({ length: review.starRating }, (_, i) => (
                <Star
                  key={i}
                  className="w-2.5 h-2.5 fill-amber-400 text-amber-400"
                />
              ))}
            </div>

            {/* Reviewer name (truncated) */}
            <span className="text-white font-medium truncate max-w-[80px]">
              {review.reviewerName.split(" ")[0]}
            </span>

            {/* Remove button */}
            <button
              onClick={() => void onRemove(review.id)}
              className="p-0.5 hover:bg-white/10 rounded transition-colors"
            >
              <X className="w-3 h-3 text-zinc-400 hover:text-white" />
            </button>
          </div>
        ))}
      </div>

      {selectedReviews.length > 1 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearAll}
          className="text-xs text-zinc-400 hover:text-white shrink-0"
        >
          {t("clear_all")}
        </Button>
      )}
    </div>
  );
}
