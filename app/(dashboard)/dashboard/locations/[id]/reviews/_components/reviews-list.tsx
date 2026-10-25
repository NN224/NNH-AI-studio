"use client";

import React from "react";
import { Search, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { ReviewCardNew } from "./reply-flow/review-card-new/review-card-new";
import { InfiniteList } from "@/components/ui/infinite-list";
import { type Review, type Stats, hasDraftReply } from "../_types";

interface ReviewsListProps {
  locationId: string;
  locationName: string;
  reviews: Review[];
  stats: Stats | null;
  isLoading: boolean;
  isFetching: boolean;
  hasMore: boolean;
  error: string | null;
  fetchNextPage: () => void;
  debouncedSearch: string;
  filter: string;
  selectionMode: boolean;
  selectedReviewIds: Set<string>;
  getReviewSelectionHandler: (review: Review) => (selected: boolean) => void;
  onGenerateAI: (review: Review) => void;
  onWriteReply: (review: Review, initialText?: string) => void;
  onEditReply: (review: Review) => void;
  aiRepliesRemaining: number;
  canDraftReplies: boolean;
  isGoogleExpired: boolean;
  onReplyDeleted: (reviewId: string) => void;
  onClearFilters: () => void;
  /** Review count Google reports for the place, even when it withholds the reviews themselves. */
  googleReviewCount: number | null;
}

export function ReviewsList({
  locationId,
  locationName,
  reviews,
  stats,
  isLoading,
  isFetching,
  hasMore,
  error,
  fetchNextPage,
  debouncedSearch,
  filter,
  selectionMode,
  selectedReviewIds,
  getReviewSelectionHandler,
  onGenerateAI,
  onWriteReply,
  onEditReply,
  aiRepliesRemaining,
  canDraftReplies,
  isGoogleExpired,
  onReplyDeleted,
  onClearFilters,
  googleReviewCount,
}: ReviewsListProps): React.JSX.Element {
  const t = useTranslations("reviews_page");
  const isFiltered = debouncedSearch !== "" || filter !== "all";
  const hiddenByGoogle = !isFiltered && (googleReviewCount ?? 0) > 0;

  return (
    <div className="divide-y divide-border">
      {error && (
        <div className="p-4 bg-danger-bg/10 border-b border-danger-border/20 text-danger text-sm">
          <p className="font-medium">{t("failed_load_reviews")}</p>
          <p className="text-xs text-danger/80 mt-0.5">{error}</p>
        </div>
      )}

      {reviews.length > 0 ? (
        <InfiniteList
          hasMore={hasMore}
          isFetching={isFetching}
          fetchNextPage={fetchNextPage}
          loadingIndicator={
            <div className="flex items-center justify-center gap-2 py-4 text-ui-7">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">{t("loading_more")}</span>
            </div>
          }
          endMessage={
            reviews.length > 20 ? (
              <span>
                {t("seen_all_reviews", {
                  count: stats?.totalCount ?? reviews.length,
                })}
              </span>
            ) : undefined
          }
        >
          {reviews.map((review) => {
            const isUrgentReview =
              review.starRating <= 2 &&
              !review.isReplied &&
              !hasDraftReply(review);

            return (
              <div
                key={review.id}
                className={cn(
                  "p-4",
                  isUrgentReview &&
                    "bg-danger-bg/5 border-s-2 border-danger-border",
                )}
              >
                <ReviewCardNew
                  review={{
                    id: review.id,
                    locationId,
                    reviewerName: review.reviewerName,
                    reviewerPhotoUrl: review.reviewerPhotoUrl ?? null,
                    starRating: review.starRating,
                    comment: review.comment,
                    reply: review.reply ?? null,
                    isReplied: review.isReplied,
                    reviewDate: new Date(review.createTime),
                  }}
                  compact={true}
                  selectable={selectionMode}
                  isSelected={selectedReviewIds.has(review.id)}
                  onSelectionChange={getReviewSelectionHandler(review)}
                  onGenerateAIReply={() => onGenerateAI(review)}
                  onWriteReply={(_r, text) => onWriteReply(review, text)}
                  locationName={locationName}
                  onEditReply={() => onEditReply(review)}
                  repliesRemaining={aiRepliesRemaining}
                  canDraftReplies={canDraftReplies && !isGoogleExpired}
                  onReplyDeleted={onReplyDeleted}
                />
              </div>
            );
          })}
        </InfiniteList>
      ) : isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="p-8">
          <EmptyState
            icon={Search}
            title={
              hiddenByGoogle
                ? t("reviews_hidden_by_google_title")
                : t("no_reviews_found")
            }
            description={
              isFiltered
                ? t("adjust_filters")
                : hiddenByGoogle
                  ? t("reviews_hidden_by_google_desc", {
                      count: googleReviewCount ?? 0,
                    })
                  : t("reviews_appear_here")
            }
            actions={
              isFiltered ? (
                <Button size="sm" onClick={onClearFilters}>
                  {t("clear_filters")}
                </Button>
              ) : undefined
            }
          />
        </div>
      )}
    </div>
  );
}
