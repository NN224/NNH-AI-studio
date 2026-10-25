"use client";

import type React from "react";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { triggerBatchReplyAction } from "@/app/actions/reviews";
import type { LocationReviewsResult, ReviewsFilter } from "@/app/data/reviews";
import type { ReviewTriage } from "@/app/data/review-triage";
import { getReviewsVerdict } from "@/lib/reviews/review-verdict";
import { logError } from "@/lib/logger";

import {
  type SortBy,
  type ReplyDialogMode,
  type Review,
  isPlanErrorCode,
  usePlanErrorToast,
} from "./_types";
import { useInfiniteReviews } from "./_hooks/use-infinite-reviews";
import { useReviewSelection } from "./_hooks/use-review-selection";
import { ExpiredGoogleBanner } from "./_components/expired-google-banner";
import { ReviewsVerdictCard } from "./_components/reviews-verdict-card";
import { StarOnlyGroup } from "./_components/star-only-group";
import { ReviewsToolbar } from "./_components/reviews-toolbar";
import { ReviewsSelectionBar } from "./_components/reviews-selection-bar";
import { ReviewsList } from "./_components/reviews-list";
import { ReviewsDialogs } from "./_components/reviews-dialogs";
import { BatchPublishDialog } from "./_components/batch-publish-dialog";

interface ReviewsClientProps {
  locationId: string;
  initialLocationData: {
    name: string;
    placeId?: string | null;
    mapsUri?: string | null;
    logoUrl?: string | null;
    googleReviewCount?: number | null;
  };
  canDraftReplies: boolean;
  repliesUsed: number;
  repliesLimit: number;
  repliesRemaining: number;
  initialReviewsData?: LocationReviewsResult | null;
  triage: ReviewTriage;
  initialFilter?: ReviewsFilter;
  initialSortBy?: SortBy;
  initialAutoReplyPreferences?: {
    autonomousEnabled: boolean;
    autoReplyPositive: boolean;
    autoReplyNegative: boolean;
  } | null;
  isGoogleExpired?: boolean;
}

export function ReviewsClient({
  locationId,
  initialLocationData,
  canDraftReplies,
  repliesLimit,
  repliesRemaining,
  initialReviewsData = null,
  triage,
  initialFilter = "all",
  initialSortBy = "date_desc",
  initialAutoReplyPreferences = null,
  isGoogleExpired = false,
}: ReviewsClientProps): React.JSX.Element {
  const t = useTranslations("reviews_page");
  const showPlanErrorToast = usePlanErrorToast();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filter, setFilter] = useState<ReviewsFilter>(initialFilter);
  const [sortBy, setSortBy] = useState<SortBy>(initialSortBy);

  // Dialog states
  const [aiReplyDialogOpen, setAiReplyDialogOpen] = useState(false);
  const [templateManagerOpen, setTemplateManagerOpen] = useState(false);
  const [reviewLinkDialogOpen, setReviewLinkDialogOpen] = useState(false);
  const [autoReplyModalOpen, setAutoReplyModalOpen] = useState(false);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);

  const [selectedReview, setSelectedReview] = useState<{
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  } | null>(null);
  const [existingReply, setExistingReply] = useState<string | null>(null);
  const [replyDialogInitialText, setReplyDialogInitialText] = useState<
    string | null
  >(null);
  const [replyDialogInitialMode, setReplyDialogInitialMode] =
    useState<ReplyDialogMode>("template");

  const [isBatchGenerating, setIsBatchGenerating] = useState(false);
  const [isBatchPublishing, setIsBatchPublishing] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reviews data hook with local state update helpers
  const {
    reviews,
    stats,
    isLoading,
    isFetching,
    hasMore,
    error,
    fetchNextPage,
    refresh,
    updateReviewLocal,
    deleteReviewReplyLocal,
    markReviewsPublishedLocal,
  } = useInfiniteReviews(
    locationId,
    filter,
    debouncedSearch,
    sortBy,
    initialReviewsData,
  );

  // Selection hook
  const {
    selectionMode,
    setSelectionMode,
    selectedReviews,
    selectedReviewIds,
    visibleUnrepliedCount,
    selectedDraftReviews,
    selectedUnrepliedReviews,
    clearSelectedReviews,
    deselectReview,
    selectAllVisibleUnreplied,
    selectAllWithDrafts,
    getReviewSelectionHandler,
  } = useReviewSelection({
    reviews,
    filter,
    searchQuery: debouncedSearch,
    sortBy,
  });

  const aiRepliesRemaining =
    canDraftReplies && !isGoogleExpired ? repliesRemaining : 0;

  // Single review handlers
  const openReplyDialog = (
    review: Review,
    mode: ReplyDialogMode,
    currentReply: string | null,
    initialText: string | null = null,
  ): void => {
    setSelectedReview({
      id: review.id,
      locationId,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
    });
    setReplyDialogInitialMode(mode);
    setExistingReply(currentReply);
    setReplyDialogInitialText(initialText);
    setAiReplyDialogOpen(true);
  };

  const handleGenerateAI = (review: Review): void => {
    openReplyDialog(review, "ai", null);
  };

  const handleWriteReply = (review: Review, initialText?: string): void => {
    openReplyDialog(review, "manual", null, initialText ?? null);
  };

  const handleEditReply = (review: Review): void => {
    openReplyDialog(review, "manual", review.reply ?? null);
  };

  // Step 5: Update local state without calling refresh()
  const handleReplySuccess = (): void => {
    if (selectedReview) {
      updateReviewLocal(selectedReview.id, existingReply ?? "replied");
    }
    router.refresh();
  };

  const handleReplyDeleted = useCallback(
    (reviewId: string): void => {
      deleteReviewReplyLocal(reviewId);
    },
    [deleteReviewReplyLocal],
  );

  // Batch reply generation
  const handleBatchGenerateReplies = async (): Promise<void> => {
    if (isGoogleExpired) {
      toast.error(t("google_reconnect_toast"));
      return;
    }

    if (selectedReviews.length === 0) {
      toast.error(t("select_at_least_one"));
      return;
    }

    const unrepliedIds = selectedUnrepliedReviews.map((r) => r.id);
    if (unrepliedIds.length === 0) {
      toast.info(t("all_have_replies_or_drafts"));
      return;
    }

    if (
      !canDraftReplies ||
      (Number.isFinite(repliesRemaining) && repliesRemaining <= 0)
    ) {
      toast.error(t("no_ai_replies_remaining_toast"));
      return;
    }

    let reviewIdsToDraft = unrepliedIds;
    if (
      Number.isFinite(repliesRemaining) &&
      unrepliedIds.length > repliesRemaining
    ) {
      toast.info(
        t("remaining_quota_exceeded_toast", {
          remaining: repliesRemaining,
        }),
      );
      reviewIdsToDraft = unrepliedIds.slice(0, repliesRemaining);
    }

    setIsBatchGenerating(true);
    try {
      const result = await triggerBatchReplyAction({
        locationId,
        reviewIds: reviewIdsToDraft,
        mode: "draft",
      });

      if (result.success === true && result.data) {
        toast.success(result.data.message);
        clearSelectedReviews();
        setSelectionMode(false);
        setTimeout(() => {
          refresh();
        }, 3000);
      } else if (isPlanErrorCode(result.code)) {
        showPlanErrorToast(result);
      } else {
        toast.error(result.error || t("failed_batch_reply"));
      }
    } catch (err) {
      logError("Batch reply error:", err);
      toast.error(t("failed_generate_replies"));
    } finally {
      setIsBatchGenerating(false);
    }
  };

  const showStarOnlyGroup =
    triage.starOnly.count > 0 &&
    (filter === "all" || filter === "pending") &&
    debouncedSearch.trim() === "";

  const handleClearFilters = (): void => {
    setSearchQuery("");
    setDebouncedSearch("");
    setFilter("all");
  };

  if (isLoading && reviews.length === 0) return <PageSkeleton />;

  return (
    <div className="space-y-3">
      {/* Expired Google banner */}
      <ExpiredGoogleBanner isGoogleExpired={isGoogleExpired} />

      <ReviewsVerdictCard
        verdict={getReviewsVerdict(triage)}
        waitingCount={stats?.pendingCount ?? 0}
        onShowLowStar={() => setFilter("negative_pending")}
        onShowPending={() => setFilter("pending")}
        repliesRemaining={repliesRemaining}
        repliesLimit={repliesLimit}
        autoReplyEnabled={
          initialAutoReplyPreferences?.autonomousEnabled ?? false
        }
        onOpenTemplates={() => setTemplateManagerOpen(true)}
        onOpenAutoReply={() => setAutoReplyModalOpen(true)}
        onOpenGetReviews={() => setReviewLinkDialogOpen(true)}
      />

      {/* Reviews inbox container */}
      <Card className="gap-0 py-0 overflow-hidden">
        {/* Toolbar */}
        <ReviewsToolbar
          filter={filter}
          onFilterChange={setFilter}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          sortBy={sortBy}
          onSortByChange={setSortBy}
          selectionMode={selectionMode}
          onToggleSelectionMode={() => setSelectionMode((prev) => !prev)}
        />

        {/* Bulk selection action bar */}
        {selectionMode && (
          <ReviewsSelectionBar
            selectedReviews={selectedReviews}
            onDeselectReview={deselectReview}
            onClearAll={clearSelectedReviews}
            visibleUnrepliedCount={visibleUnrepliedCount}
            onSelectVisibleUnreplied={selectAllVisibleUnreplied}
            onSelectAllWithDrafts={selectAllWithDrafts}
            canDraftReplies={canDraftReplies}
            repliesRemaining={repliesRemaining}
            isGoogleExpired={isGoogleExpired}
            onBatchGenerateReplies={() => void handleBatchGenerateReplies()}
            isBatchGenerating={isBatchGenerating}
            selectedDraftCount={selectedDraftReviews.length}
            onOpenPublishConfirm={() => setPublishConfirmOpen(true)}
            isBatchPublishing={isBatchPublishing}
          />
        )}

        {sortBy === "priority" && (
          <p className="px-4 pt-3 text-xs text-muted-foreground">
            {t("sorted_by_priority_hint")}
          </p>
        )}

        {showStarOnlyGroup && (
          <div className="border-b border-border p-4">
            <StarOnlyGroup
              locationId={locationId}
              businessName={initialLocationData?.name ?? ""}
              starOnly={triage.starOnly}
              onReply={(row) =>
                handleWriteReply({
                  ...row,
                  comment: null,
                  updateTime: row.createTime,
                  isReplied: false,
                })
              }
              onSent={() => {
                router.refresh();
                refresh();
              }}
            />
          </div>
        )}

        {/* Reviews List */}
        <ReviewsList
          locationId={locationId}
          locationName={initialLocationData?.name ?? ""}
          reviews={reviews}
          stats={stats}
          isLoading={isLoading}
          isFetching={isFetching}
          hasMore={hasMore}
          error={error}
          fetchNextPage={fetchNextPage}
          debouncedSearch={debouncedSearch}
          filter={filter}
          selectionMode={selectionMode}
          selectedReviewIds={selectedReviewIds}
          getReviewSelectionHandler={getReviewSelectionHandler}
          onGenerateAI={handleGenerateAI}
          onWriteReply={handleWriteReply}
          onEditReply={handleEditReply}
          aiRepliesRemaining={aiRepliesRemaining}
          canDraftReplies={canDraftReplies}
          isGoogleExpired={isGoogleExpired}
          onReplyDeleted={handleReplyDeleted}
          onClearFilters={handleClearFilters}
          googleReviewCount={initialLocationData.googleReviewCount ?? null}
        />
      </Card>

      {/* Dialogs */}
      <ReviewsDialogs
        locationId={locationId}
        locationName={initialLocationData?.name || "Your Business"}
        placeId={initialLocationData?.placeId}
        mapsUri={initialLocationData?.mapsUri}
        logoUrl={initialLocationData?.logoUrl}
        selectedReview={selectedReview}
        existingReply={existingReply}
        replyDialogInitialMode={replyDialogInitialMode}
        replyDialogInitialText={replyDialogInitialText}
        aiReplyDialogOpen={aiReplyDialogOpen}
        onAiReplyDialogOpenChange={(open) => {
          setAiReplyDialogOpen(open);
          if (!open) {
            setSelectedReview(null);
            setExistingReply(null);
          }
        }}
        onReplySuccess={handleReplySuccess}
        templateManagerOpen={templateManagerOpen}
        onTemplateManagerOpenChange={setTemplateManagerOpen}
        reviewLinkDialogOpen={reviewLinkDialogOpen}
        onReviewLinkDialogOpenChange={setReviewLinkDialogOpen}
        autoReplyModalOpen={autoReplyModalOpen}
        onAutoReplyModalOpenChange={setAutoReplyModalOpen}
        initialAutoReplyPreferences={initialAutoReplyPreferences}
      />

      {/* Bulk Publish Confirmation Dialog */}
      {publishConfirmOpen && (
        <BatchPublishDialog
          open={publishConfirmOpen}
          onOpenChange={setPublishConfirmOpen}
          locationId={locationId}
          selectedDraftReviews={selectedDraftReviews}
          isBatchPublishing={isBatchPublishing}
          setIsBatchPublishing={setIsBatchPublishing}
          onPublishComplete={(publishedIds) => {
            markReviewsPublishedLocal(publishedIds);
            clearSelectedReviews();
            setSelectionMode(false);
          }}
        />
      )}
    </div>
  );
}
