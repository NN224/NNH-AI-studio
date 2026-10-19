"use client";

import type React from "react";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Search,
  Loader2,
  CheckSquare,
  RefreshCw,
  AlertCircle,
  QrCode,
  ArrowUpDown,
  FileText,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { EmptyState, PageSkeleton } from "@/components/locations/shared";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  CustomSelectContent as SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { ReviewCardNew } from "@/components/reviews/review-card-new";
import { InfiniteList } from "@/components/ui/infinite-list";
import type { SelectedReview } from "@/lib/types/reviews";
import { logWarn } from "@/lib/logger";
import type { ReviewTemplate } from "@/lib/db/schema";
import type { LocationReviewsResult } from "@/app/data/reviews";

// New components for Rating Recovery design
import { RatingRecoveryHero } from "@/components/reviews/rating-recovery-hero";
import {
  RecoveryActions,
  generateRecoveryActions,
} from "@/components/reviews/recovery-actions";
import { SelectedReviewsBar } from "@/components/reviews/selected-reviews-bar";
import {
  getReviewTopicsAction,
  getPatternSummaryAction,
  getUnaddressedComplaintsAction,
  getRatingDistributionAction,
  getRatingTrendAction,
} from "@/app/actions/review-patterns";
import {
  triggerBatchReplyAction,
  getReviewsPageAction,
  postReply,
} from "@/app/actions/reviews";
import { getReviewTemplatesAction } from "@/app/actions/review-templates";
import { logError } from "@/lib/logger";

// New insight components
import { TopicsCard, type TopicItem } from "@/components/reviews/topics-card";
import { ImprovementPlanCard } from "@/components/reviews/improvement-plan-card";

const DynamicAIReplyDialog = dynamic(
  () =>
    import("@/components/reviews/ai-reply-dialog").then(
      (mod) => mod.AIReplyDialog,
    ),
  { ssr: false },
);

const DynamicTemplateManagerDialog = dynamic(
  () =>
    import("@/components/reviews/template-manager-dialog").then(
      (mod) => mod.TemplateManagerDialog,
    ),
  { ssr: false },
);

const DynamicGetReviewLinkDialog = dynamic(
  () =>
    import("@/components/reviews/get-review-link-dialog").then(
      (mod) => mod.GetReviewLinkDialog,
    ),
  { ssr: false },
);

const DynamicViewPlanDialog = dynamic(
  () =>
    import("@/components/reviews/view-plan-dialog").then(
      (mod) => mod.ViewPlanDialog,
    ),
  { ssr: false },
);

function AutoReplyPanelLoading(): React.JSX.Element {
  return (
    <div className="rounded-2xl border border-border/30 bg-zinc-900/30 p-4">
      <div className="space-y-3">
        <div className="h-5 w-40 animate-pulse rounded bg-zinc-800" />
        <div className="h-4 w-full animate-pulse rounded bg-zinc-800/70" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-800/60" />
      </div>
    </div>
  );
}

const DynamicAutoReplySettingsPanel = dynamic(
  () =>
    import("@/components/reviews/auto-reply-settings").then(
      (mod) => mod.AutoReplySettingsPanel,
    ),
  {
    ssr: false,
    loading: () => <AutoReplyPanelLoading />,
  },
);

// ============================================================================
// Types
// ============================================================================

type SortBy =
  | "date_desc"
  | "date_asc"
  | "rating_desc"
  | "rating_asc"
  | "pending_first";

type ReplyDialogMode = "template" | "ai" | "manual";

type ReviewTopic = {
  emoji: string;
  name: string;
  count: number;
  sentiment: "positive" | "negative" | "neutral";
};

interface Review {
  id: string;
  reviewerName: string;
  reviewerPhotoUrl?: string | null;
  starRating: number;
  comment: string | null;
  createTime: string;
  updateTime: string;
  reply?: string | null;
  isReplied: boolean;
}

interface Stats {
  totalCount: number;
  averageRating: number;
  pendingCount: number;
  repliedCount: number;
}

// ============================================================================
// Props — server-prefetched data eliminates 2 client round-trips
// ============================================================================

interface ReviewsClientProps {
  locationId: string;
  initialLocationData: {
    name: string;
    placeId?: string | null;
    mapsUri?: string | null;
    logoUrl?: string | null;
  };
  canDraftReplies: boolean;
  repliesUsed: number;
  repliesLimit: number;
  repliesRemaining: number;
  initialReviewsData?: LocationReviewsResult | null;
  initialFilter?: "all" | "pending" | "replied" | "negative";
  initialSortBy?: SortBy;
  initialAutoReplyPreferences?: {
    autonomousEnabled: boolean;
    autoReplyPositive: boolean;
    autoReplyNegative: boolean;
  } | null;
}

// ============================================================================
// Custom Hook for Infinite Reviews
// ============================================================================

type ReviewActionRow = {
  id: string;
  reviewerName?: string | null;
  reviewerPhotoUrl?: string | null;
  starRating?: number | null;
  comment?: string | null;
  reply?: string | null;
  isReplied?: boolean | null;
  createTime?: string | null;
  updateTime?: string | null;
  reviewDate?: string | Date | null;
  createdAt?: string | Date | null;
};

function toIsoString(value: string | Date | null | undefined): string {
  if (value instanceof Date) {
    return value.toISOString();
  }

  return typeof value === "string" ? value : "";
}

function normalizeReviewRow(review: ReviewActionRow): Review {
  return {
    id: review.id,
    reviewerName:
      (review.reviewerName ?? "").trim() !== ""
        ? (review.reviewerName as string)
        : "Anonymous",
    reviewerPhotoUrl: review.reviewerPhotoUrl ?? null,
    starRating:
      review.starRating !== null &&
      review.starRating !== undefined &&
      !Number.isNaN(review.starRating)
        ? review.starRating
        : 5,
    comment: review.comment ?? null,
    createTime: toIsoString(review.createTime ?? review.reviewDate),
    updateTime: toIsoString(review.updateTime ?? review.createdAt),
    reply: (review.reply ?? "").trim() !== "" ? (review.reply ?? null) : null,
    isReplied: review.isReplied === true,
  };
}

function hasDraftReply(review: Pick<Review, "reply" | "isReplied">): boolean {
  return (review.reply ?? "").trim() !== "" && review.isReplied !== true;
}

function canGenerateReplyDraft(
  review: Pick<Review, "reply" | "isReplied">,
): boolean {
  return review.isReplied !== true && !hasDraftReply(review);
}

type PlanErrorResult = {
  code?: string;
  used?: number;
  limit?: number;
};

function isPlanErrorCode(code: string | undefined): boolean {
  return code === "UPGRADE_REQUIRED" || code === "QUOTA_EXCEEDED";
}

function usePlanErrorToast(): (result: PlanErrorResult) => void {
  const tPlan = useTranslations("plan");
  const router = useRouter();

  return useCallback(
    (result: PlanErrorResult): void => {
      const isQuota = result.code === "QUOTA_EXCEEDED";
      // Fixed id so repeated failures (e.g. refetches) don't stack toasts
      toast.error(
        isQuota
          ? tPlan("quota_exceeded_title")
          : tPlan("upgrade_required_title"),
        {
          id: "plan-error",
          description: isQuota
            ? tPlan("quota_exceeded_desc", {
                used: result.used ?? 0,
                limit: result.limit ?? 0,
              })
            : tPlan("upgrade_required_desc"),
          action: {
            label: tPlan("upgrade_cta"),
            onClick: () => router.push("/pricing"),
          },
        },
      );
    },
    [tPlan, router],
  );
}

function isNegativeReview(starRating: number): boolean {
  return starRating <= 3;
}

function useInfiniteReviews(
  locationId: string,
  filter: "all" | "pending" | "replied" | "negative",
  searchQuery: string,
  sortBy: SortBy,
  initialData?: LocationReviewsResult | null,
): {
  reviews: Review[];
  stats: Stats | null;
  isLoading: boolean;
  isFetching: boolean;
  hasMore: boolean;
  error: string | null;
  fetchNextPage: () => void;
  refresh: () => void;
} {
  const [reviews, setReviews] = useState<Review[]>(
    () => initialData?.reviews ?? [],
  );
  const [stats, setStats] = useState<Stats | null>(() =>
    initialData !== null && initialData !== undefined
      ? {
          totalCount: initialData.totalCount,
          averageRating: initialData.averageRating,
          pendingCount: initialData.pendingCount,
          repliedCount: initialData.repliedCount,
        }
      : null,
  );
  const [isLoading, setIsLoading] = useState(
    initialData === null || initialData === undefined,
  );
  const [isFetching, setIsFetching] = useState(false);
  const [hasMore, setHasMore] = useState(initialData?.hasMore ?? true);
  const [page, setPage] = useState(initialData?.page ?? 1);
  const [error, setError] = useState<string | null>(null);

  const prevLocationRef = useRef<string | null>(
    initialData !== null && initialData !== undefined ? locationId : null,
  );
  const prevFilterRef = useRef(filter);
  const prevSearchRef = useRef(searchQuery);
  const prevSortRef = useRef(sortBy);
  const showPlanErrorToast = usePlanErrorToast();

  const fetchReviews = useCallback(
    async (pageNum: number, reset = false) => {
      if (!reset && isFetching) return;

      setIsFetching(true);
      setError(null);

      try {
        const result = await getReviewsPageAction({
          locationId,
          page: pageNum,
          pageSize: 20,
          filter: filter !== "all" ? filter : undefined,
          search:
            (searchQuery.trim() ?? "") !== "" ? searchQuery.trim() : undefined,
          sortBy,
        });

        if (!result.success || !result.data) {
          const errorMessage =
            (result.error ?? "") !== ""
              ? (result.error ?? "")
              : "Failed to fetch reviews";
          if (isPlanErrorCode(result.code)) {
            logWarn(
              "Plan limit reached - reviews page available in basic mode",
            );
            showPlanErrorToast(result);
            setError(null);
            setStats({
              totalCount: 0,
              averageRating: 0,
              pendingCount: 0,
              repliedCount: 0,
            });
            return;
          }

          throw new Error(errorMessage);
        }

        const data = result.data;

        if (pageNum === 1 || reset) {
          setStats({
            totalCount: data.totalCount,
            averageRating: data.averageRating,
            pendingCount: data.pendingCount,
            repliedCount: data.repliedCount,
          });
        }

        const normalizedReviews = (data.reviews as ReviewActionRow[]).map(
          normalizeReviewRow,
        );

        setReviews((prev) =>
          reset ? normalizedReviews : [...prev, ...normalizedReviews],
        );
        setHasMore(data.hasMore);
        setPage(pageNum);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
        if (page === 1) {
          setStats({
            totalCount: 0,
            averageRating: 0,
            pendingCount: 0,
            repliedCount: 0,
          });
        }
      } finally {
        setIsLoading(false);
        setIsFetching(false);
      }
    },
    [
      locationId,
      filter,
      searchQuery,
      sortBy,
      isFetching,
      page,
      showPlanErrorToast,
    ],
  );

  useEffect(() => {
    if (prevLocationRef.current === locationId) {
      return;
    }

    prevLocationRef.current = locationId;
    setIsLoading(true);
    setReviews([]);
    setPage(1);
    setHasMore(true);
    void fetchReviews(1, true);
  }, [fetchReviews, locationId]);

  useEffect(() => {
    if (
      prevFilterRef.current !== filter ||
      prevSearchRef.current !== searchQuery ||
      prevSortRef.current !== sortBy
    ) {
      prevFilterRef.current = filter;
      prevSearchRef.current = searchQuery;
      prevSortRef.current = sortBy;

      setIsLoading(true);
      setReviews([]);
      setPage(1);
      setHasMore(true);
      void fetchReviews(1, true);
    }
  }, [filter, searchQuery, sortBy, fetchReviews]);

  const fetchNextPage = useCallback(() => {
    if (!isFetching && hasMore) {
      void fetchReviews(page + 1);
    }
  }, [fetchReviews, isFetching, hasMore, page]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setReviews([]);
    setPage(1);
    setHasMore(true);
    void fetchReviews(1, true);
  }, [fetchReviews]);

  return {
    reviews,
    stats,
    isLoading,
    isFetching,
    hasMore,
    error,
    fetchNextPage,
    refresh,
  };
}

// ============================================================================
// Main Component
// ============================================================================

export function ReviewsClient({
  locationId,
  initialLocationData,
  canDraftReplies,
  repliesUsed,
  repliesLimit,
  repliesRemaining,
  initialReviewsData = null,
  initialFilter = "all",
  initialSortBy = "date_desc",
  initialAutoReplyPreferences = null,
}: ReviewsClientProps): React.ReactElement {
  const t = useTranslations("reviews_page");
  const tRecovery = useTranslations("recovery");
  const tTemplates = useTranslations("review_templates");
  const tPlan = useTranslations("plan");
  const showPlanErrorToast = usePlanErrorToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filter, setFilter] = useState<
    "all" | "pending" | "replied" | "negative"
  >(initialFilter);
  const [sortBy, setSortBy] = useState<SortBy>(initialSortBy);
  const [aiReplyDialogOpen, setAiReplyDialogOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [templateManagerOpen, setTemplateManagerOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<{
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  } | null>(null);
  const [existingReply, setExistingReply] = useState<string | null>(null);
  const [replyDialogInitialMode, setReplyDialogInitialMode] =
    useState<ReplyDialogMode>("template");
  const [activeTemplates, setActiveTemplates] = useState<ReviewTemplate[]>([]);
  const [templateStatsLoadError, setTemplateStatsLoadError] = useState(false);

  // Get Review Link Dialog
  const [reviewLinkDialogOpen, setReviewLinkDialogOpen] = useState(false);

  // ✅ Use server-prefetched data instead of client-side fetch
  const locationData = initialLocationData;
  const aiRepliesRemaining = canDraftReplies ? repliesRemaining : 0;
  const showRepliesMeter = Number.isFinite(repliesLimit);

  // View Plan Dialog
  const [viewPlanDialogOpen, setViewPlanDialogOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<{
    topic: string;
    count: number;
    impact?: number;
  } | null>(null);

  // Review topics (hurting/helping) from pattern analysis
  const [hurtingTopics, setHurtingTopics] = useState<ReviewTopic[]>([]);
  const [helpingTopics, setHelpingTopics] = useState<ReviewTopic[]>([]);
  const [isLoadingTopics, setIsLoadingTopics] = useState(true);

  // Pattern summary and unaddressed complaints
  const [patternSummary, setPatternSummary] = useState<{
    totalPatterns: number;
    unaddressedComplaints: number;
    topComplaints: string[];
    topPraises: string[];
  } | null>(null);

  // Rating distribution from database
  const [ratingDistribution, setRatingDistribution] = useState<
    Record<1 | 2 | 3 | 4 | 5, number>
  >({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });

  const [ratingChangeThisMonth, setRatingChangeThisMonth] = useState<number>(0);
  const [unaddressedComplaints, setUnaddressedComplaints] = useState<
    Array<{
      id: string;
      topic: string;
      emoji: string;
      displayName: string;
      occurrenceCount: number;
      severity: string | null;
    }>
  >([]);

  // Batch reply generation state
  const [isBatchGenerating, setIsBatchGenerating] = useState(false);

  // Batch publish state
  const [isBatchPublishing, setIsBatchPublishing] = useState(false);
  const [publishProgress, setPublishProgress] = useState({
    current: 0,
    total: 0,
  });
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);

  // Local state for selected reviews
  const [selectedReviews, setSelectedReviews] = useState<SelectedReview[]>([]);
  const selectedReviewIds = useMemo(
    () => new Set(selectedReviews.map((review) => review.id)),
    [selectedReviews],
  );

  const toggleReviewSelection = useCallback((review: SelectedReview): void => {
    setSelectedReviews((prev) => {
      const exists = prev.some((r) => r.id === review.id);
      if (exists) {
        return prev.filter((r) => r.id !== review.id);
      }
      return [...prev, review];
    });
  }, []);

  const clearSelectedReviews = useCallback((): void => {
    setSelectedReviews([]);
  }, []);

  const deselectReview = useCallback((reviewId: string): void => {
    setSelectedReviews((prev) => prev.filter((r) => r.id !== reviewId));
  }, []);

  // Debounce search
  useEffect((): (() => void) => {
    const timer = setTimeout((): void => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadTemplateStats = useCallback(async (): Promise<void> => {
    try {
      const result = await getReviewTemplatesAction({
        locationId,
        activeOnly: true,
      });

      if (result.success === true && result.data !== undefined) {
        setActiveTemplates(result.data.templates);
        setTemplateStatsLoadError(false);
        return;
      }
    } catch (error) {
      logWarn("Failed to load template stats for reviews page", {
        locationId,
        error,
      });
    }
    setTemplateStatsLoadError(true);
  }, [locationId]);

  useEffect((): (() => void) => {
    const timer = window.setTimeout((): void => {
      void loadTemplateStats();
    }, 180);

    return (): void => {
      window.clearTimeout(timer);
    };
  }, [loadTemplateStats]);

  // Load review topics from pattern analysis
  useEffect((): (() => void) => {
    async function loadTopics(): Promise<void> {
      setIsLoadingTopics(true);
      try {
        const result = await getReviewTopicsAction({ locationId });
        if (
          result.success === true &&
          result.data !== undefined &&
          result.data !== null
        ) {
          setHurtingTopics(result.data.hurtingTopics);
          setHelpingTopics(result.data.helpingTopics);
        } else if (
          result.error !== null &&
          result.error !== undefined &&
          (result.error ?? "") !== ""
        ) {
          if (isPlanErrorCode(result.code)) {
            logWarn("Plan limit reached - review topics unavailable");
            showPlanErrorToast(result);
          } else {
            logError("Failed to load review topics:", result.error);
          }
        }
      } catch (error) {
        logError("Failed to load review topics:", error);
      } finally {
        setIsLoadingTopics(false);
      }
    }

    const timer = window.setTimeout((): void => {
      void loadTopics();
    }, 220);

    return (): void => {
      window.clearTimeout(timer);
    };
  }, [locationId, showPlanErrorToast]);

  // Load pattern summary, unaddressed complaints
  useEffect((): (() => void) => {
    async function loadPatternData(): Promise<void> {
      try {
        const [summaryResult, complaintsResult] = await Promise.all([
          getPatternSummaryAction({ locationId }),
          getUnaddressedComplaintsAction({ locationId, limit: 5 }),
        ]);

        if (summaryResult.success && summaryResult.data) {
          setPatternSummary(summaryResult.data);
        } else if ((summaryResult.error ?? "") !== "") {
          logError(
            "Failed to load review pattern summary:",
            summaryResult.error,
            {
              locationId,
            },
          );
        }

        if (complaintsResult.success && complaintsResult.data) {
          setUnaddressedComplaints(complaintsResult.data);
        } else if ((complaintsResult.error ?? "") !== "") {
          logError(
            "Failed to load unaddressed complaints for reviews page:",
            complaintsResult.error,
            { locationId },
          );
        }
      } catch (error) {
        logError("Failed to load review pattern data:", error, { locationId });
        setPatternSummary(null);
        setUnaddressedComplaints([]);
      }
    }

    const timer = window.setTimeout((): void => {
      void loadPatternData();
    }, 260);

    return (): void => {
      window.clearTimeout(timer);
    };
  }, [locationId]);

  // Load rating distribution and trend
  useEffect((): (() => void) => {
    async function loadRatingStats(): Promise<void> {
      try {
        const [distributionResult, trendResult] = await Promise.all([
          getRatingDistributionAction({ locationId }),
          getRatingTrendAction({ locationId }),
        ]);

        if (distributionResult.success && distributionResult.data) {
          setRatingDistribution(distributionResult.data);
        } else if ((distributionResult.error ?? "") !== "") {
          logError(
            "Failed to load review rating distribution:",
            distributionResult.error,
            { locationId },
          );
        }

        if (trendResult.success && trendResult.data) {
          setRatingChangeThisMonth(trendResult.data.ratingChange);
        } else if ((trendResult.error ?? "") !== "") {
          logError("Failed to load review rating trend:", trendResult.error, {
            locationId,
          });
        }
      } catch (error) {
        logError("Failed to load review rating stats:", error, { locationId });
        setRatingDistribution({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
        setRatingChangeThisMonth(0);
      }
    }

    const timer = window.setTimeout((): void => {
      void loadRatingStats();
    }, 300);

    return (): void => {
      window.clearTimeout(timer);
    };
  }, [locationId]);

  // Clear selection when leaving selection mode
  useEffect(() => {
    if (!selectionMode) {
      clearSelectedReviews();
    }
  }, [clearSelectedReviews, selectionMode]);

  const {
    reviews,
    stats,
    isLoading,
    isFetching,
    hasMore,
    error,
    fetchNextPage,
    refresh,
  } = useInfiniteReviews(
    locationId,
    filter,
    debouncedSearch,
    sortBy,
    initialReviewsData,
  );

  // Select all unreplied reviews in one click
  const selectAllUnreplied = useCallback(() => {
    const unreplied: SelectedReview[] = reviews
      .filter((review) => canGenerateReplyDraft(review))
      .map((r) => ({
        id: r.id,
        reviewerName: r.reviewerName,
        starRating: r.starRating,
        comment: r.comment ?? null,
        isReplied: r.isReplied,
        hasDraft: hasDraftReply(r),
      }));
    setSelectedReviews(unreplied);
    if (selectionMode === false) setSelectionMode(true);
  }, [reviews, selectionMode]);

  // Select all reviews that have a draft reply
  const selectAllWithDrafts = useCallback(() => {
    const withDrafts: SelectedReview[] = reviews
      .filter((review) => hasDraftReply(review))
      .map((r) => ({
        id: r.id,
        reviewerName: r.reviewerName,
        starRating: r.starRating,
        comment: r.comment ?? null,
        isReplied: r.isReplied,
        hasDraft: true,
      }));
    setSelectedReviews(withDrafts);
    if (selectionMode === false) setSelectionMode(true);
  }, [reviews, selectionMode]);

  const selectedDraftReviews = useMemo(() => {
    return selectedReviews.filter((r) => r.hasDraft && !r.isReplied);
  }, [selectedReviews]);

  const openReplyDialog = (
    review: Review,
    mode: ReplyDialogMode,
    currentReply: string | null,
  ): void => {
    setSelectedReview({
      id: review.id,
      locationId: locationId,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
    });
    setReplyDialogInitialMode(mode);
    setExistingReply(currentReply);
    setAiReplyDialogOpen(true);
  };

  const handleGenerateAI = (review: Review): void => {
    openReplyDialog(review, "ai", null);
  };

  const handleWriteReply = (review: Review): void => {
    openReplyDialog(review, "manual", null);
  };

  const handleEditReply = (review: Review): void => {
    openReplyDialog(review, "manual", review.reply ?? null);
  };

  const handleReplySuccess = (): void => {
    refresh();
  };

  // Cache handlers by review ID
  const handlerCacheRef = useRef<Map<string, (selected: boolean) => void>>(
    new Map(),
  );

  useEffect(() => {
    const currentIds = new Set(reviews.map((r) => r.id));
    const cachedIds = new Set(handlerCacheRef.current.keys());
    for (const id of cachedIds) {
      if (!currentIds.has(id)) {
        handlerCacheRef.current.delete(id);
      }
    }
  }, [reviews]);

  const getReviewSelectionHandler = useCallback(
    (review: Review): ((selected: boolean) => void) => {
      const cached = handlerCacheRef.current.get(review.id);
      if (cached) return cached;

      const handler = (_selected: boolean): void => {
        const selectedReview: SelectedReview = {
          id: review.id,
          reviewerName: review.reviewerName,
          starRating: review.starRating,
          comment: review.comment,
          isReplied: review.isReplied,
          hasDraft: hasDraftReply(review),
        };
        toggleReviewSelection(selectedReview);
      };

      handlerCacheRef.current.set(review.id, handler);
      return handler;
    },
    [toggleReviewSelection],
  );

  const handleBatchGenerateReplies = async (): Promise<void> => {
    if (selectedReviews.length === 0) {
      toast.error(t("select_at_least_one"));
      return;
    }

    const unrepliedReviewIds = selectedReviews
      .filter((r) => !r.isReplied && !r.hasDraft)
      .map((r) => r.id);

    if (unrepliedReviewIds.length === 0) {
      toast.info(t("all_have_replies_or_drafts"));
      return;
    }

    setIsBatchGenerating(true);
    try {
      const result = await triggerBatchReplyAction({
        locationId,
        reviewIds: unrepliedReviewIds,
      });

      if (
        result.success === true &&
        result.data !== undefined &&
        result.data !== null
      ) {
        toast.success(result.data.message);
        clearSelectedReviews();
        setSelectionMode(false);
        setTimeout(() => {
          refresh();
        }, 3000);
      } else if (isPlanErrorCode(result.code)) {
        showPlanErrorToast(result);
      } else {
        toast.error(
          (result.error ?? "") !== ""
            ? (result.error ?? "")
            : t("failed_batch_reply"),
        );
      }
    } catch (error) {
      logError("Batch reply error:", error);
      toast.error(t("failed_generate_replies"));
    } finally {
      setIsBatchGenerating(false);
    }
  };

  const handleBatchPublishDrafts = async (): Promise<void> => {
    if (selectedDraftReviews.length === 0) {
      toast.error(t("no_drafts_selected"));
      setPublishConfirmOpen(false);
      return;
    }

    const total = selectedDraftReviews.length;
    setIsBatchPublishing(true);
    setPublishProgress({ current: 0, total });

    let publishedCount = 0;
    let failedCount = 0;
    const failureReasons: string[] = [];

    const reviewMap = new Map(reviews.map((r) => [r.id, r]));

    for (let i = 0; i < selectedDraftReviews.length; i++) {
      const draftItem = selectedDraftReviews[i];
      setPublishProgress({ current: i + 1, total });

      const review = reviewMap.get(draftItem.id);
      const replyText = review?.reply?.trim();

      if (!replyText) {
        failedCount++;
        failureReasons.push(`${draftItem.reviewerName}: Missing draft text`);
        continue;
      }

      try {
        const result = await postReply({
          reviewId: draftItem.id,
          replyText,
        });

        if (result.success === true) {
          publishedCount++;
        } else {
          failedCount++;
          const reason = result.error || "Failed to publish";
          failureReasons.push(`${draftItem.reviewerName}: ${reason}`);
        }
      } catch (err) {
        failedCount++;
        const reason = err instanceof Error ? err.message : "Failed to publish";
        failureReasons.push(`${draftItem.reviewerName}: ${reason}`);
      }
    }

    setIsBatchPublishing(false);
    setPublishConfirmOpen(false);
    clearSelectedReviews();
    setSelectionMode(false);

    const reasonsSummary =
      failureReasons.slice(0, 3).join("; ") +
      (failureReasons.length > 3
        ? ` (+${failureReasons.length - 3} more)`
        : "");

    if (failedCount === 0) {
      toast.success(
        t("batch_publish_summary_success", {
          published: publishedCount,
          count: publishedCount,
        }),
      );
    } else if (publishedCount > 0) {
      toast.warning(
        t("batch_publish_summary_partial", {
          published: publishedCount,
          failed: failedCount,
          reasons: reasonsSummary,
        }),
      );
    } else {
      toast.error(
        t("batch_publish_summary_failed", {
          failed: failedCount,
          reasons: reasonsSummary,
        }),
      );
    }

    refresh();
  };

  // Count unreplied negative reviews
  const unrepliedNegativeCount = useMemo(() => {
    return reviews.filter(
      (review) => isNegativeReview(review.starRating) && !review.isReplied,
    ).length;
  }, [reviews]);

  // Generate recovery actions
  const recoveryActions = useMemo(() => {
    const topIssue =
      unaddressedComplaints.length > 0
        ? {
            topic: unaddressedComplaints[0].displayName,
            count: unaddressedComplaints[0].occurrenceCount,
          }
        : hurtingTopics.length > 0
          ? { topic: hurtingTopics[0].name, count: hurtingTopics[0].count }
          : undefined;

    return generateRecoveryActions(
      {
        pendingCount: unrepliedNegativeCount,
        totalReviews: stats?.totalCount ?? 0,
        currentRating: stats?.averageRating ?? 0,
        topIssue,
      },
      tRecovery,
    );
  }, [
    stats,
    hurtingTopics,
    tRecovery,
    unaddressedComplaints,
    unrepliedNegativeCount,
  ]);

  // Reply rate
  const replyRate =
    stats?.totalCount !== null &&
    stats?.totalCount !== undefined &&
    stats.totalCount > 0
      ? Math.round(((stats.repliedCount ?? 0) / stats.totalCount) * 100)
      : 100;

  // Positive topics
  const positiveTopic: TopicItem[] = useMemo(() => {
    return helpingTopics
      .map((t) => ({
        name: t.name,
        count: t.count,
        sentiment: "positive" as const,
        emoji: t.emoji,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [helpingTopics]);

  // Negative topics
  const negativeTopic: TopicItem[] = useMemo(() => {
    return hurtingTopics
      .map((t) => ({
        name: t.name,
        count: t.count,
        sentiment: "negative" as const,
        emoji: t.emoji,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [hurtingTopics]);

  const templateCount = activeTemplates.length;
  const hasDefaultTemplate = activeTemplates.some(
    (template) => template.isDefault === true,
  );
  const defaultTemplateCount = activeTemplates.filter(
    (template) => template.isDefault === true,
  ).length;
  const locationTemplateCount = activeTemplates.filter(
    (template) =>
      template.locationId !== null && template.locationId === locationId,
  ).length;

  const templateCoverage = useMemo(
    () => [
      {
        key: "positive",
        label: tTemplates("coverage_positive"),
        ready: activeTemplates.some(
          (template) =>
            template.maxRating >= 4 &&
            (template.targetSentiment === "positive" ||
              template.targetSentiment === "all"),
        ),
      },
      {
        key: "neutral",
        label: tTemplates("coverage_neutral"),
        ready: activeTemplates.some(
          (template) =>
            template.minRating <= 3 &&
            template.maxRating >= 3 &&
            (template.targetSentiment === "neutral" ||
              template.targetSentiment === "all"),
        ),
      },
      {
        key: "negative",
        label: tTemplates("coverage_negative"),
        ready: activeTemplates.some(
          (template) =>
            template.minRating <= 2 &&
            (template.targetSentiment === "negative" ||
              template.targetSentiment === "all"),
        ),
      },
    ],
    [activeTemplates, tTemplates],
  );

  const missingCoverage = templateCoverage.find(
    (coverageItem) => coverageItem.ready !== true,
  );

  if (isLoading && reviews.length === 0) return <PageSkeleton />;

  return (
    <div className="p-4 space-y-3">
      {/* ROW 1: HERO */}
      <RatingRecoveryHero
        currentRating={stats?.averageRating ?? 0}
        totalReviews={stats?.totalCount ?? 0}
        replyRate={replyRate}
        ratingChange={ratingChangeThisMonth}
        ratingDistribution={ratingDistribution}
        patternSummary={patternSummary}
        unaddressedComplaints={unaddressedComplaints}
      />

      {/* ROW 2: INSIGHTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
        <TopicsCard
          topics={negativeTopic}
          isLoading={isLoadingTopics}
          variant="negative"
          onGetPlan={(topic) => {
            setSelectedIssue({
              topic: topic.name,
              count: topic.count,
            });
            setViewPlanDialogOpen(true);
          }}
        />

        <TopicsCard
          topics={positiveTopic}
          isLoading={isLoadingTopics}
          variant="positive"
        />

        <ImprovementPlanCard
          locationId={locationId}
          issue={
            hurtingTopics.length > 0
              ? {
                  topic: hurtingTopics[0].name,
                  count: hurtingTopics[0].count,
                }
              : null
          }
          onFilterNegative={() => setFilter("negative")}
          onViewFullPlan={() => {
            if (hurtingTopics.length > 0) {
              setSelectedIssue({
                topic: hurtingTopics[0].name,
                count: hurtingTopics[0].count,
              });
              setViewPlanDialogOpen(true);
            }
          }}
        />
      </div>

      {/* AUTO-REPLY SETTINGS */}
      <DynamicAutoReplySettingsPanel
        locationId={locationId}
        initialPreferences={initialAutoReplyPreferences}
      />

      <div className="rounded-2xl border border-orange-500 bg-gradient-to-r from-orange-500/10 via-background to-blue-500/10 p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300">
                <FileText className="h-3 w-3" />
                {tTemplates("reply_system_badge")}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {tTemplates("reply_system_title")}
              </span>
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                {tTemplates("reply_system_heading")}
              </h3>
              <p className="text-sm text-zinc-400">
                {tTemplates("reply_system_desc")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-zinc-300">
                {tTemplates("templates_ready", { count: templateCount })}
              </Badge>
              {hasDefaultTemplate === true && (
                <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300">
                  {tTemplates("default_template_ready")}
                </Badge>
              )}
              <Badge variant="outline" className="text-zinc-300">
                {tTemplates("location_templates_ready", {
                  count: locationTemplateCount,
                })}
              </Badge>
              <Badge variant="outline" className="text-zinc-300">
                {tTemplates("default_templates_count", {
                  count: defaultTemplateCount,
                })}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {templateStatsLoadError === true && templateCount === 0 ? (
                <Badge className="border border-orange-500/60 bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300">
                  {tTemplates("load_templates_failed")}
                </Badge>
              ) : (
                templateCoverage.map((coverageItem) => (
                  <Badge
                    key={coverageItem.key}
                    className={
                      coverageItem.ready === true
                        ? "border border-orange-500/60 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
                        : "border border-orange-500/60 bg-rose-500/15 text-rose-700 hover:bg-rose-500/15 dark:text-rose-300"
                    }
                  >
                    {coverageItem.label}:{" "}
                    {coverageItem.ready === true
                      ? tTemplates("coverage_ready")
                      : tTemplates("coverage_missing")}
                  </Badge>
                ))
              )}
            </div>

            {missingCoverage !== undefined && (
              <p className="text-xs text-zinc-400">
                {tTemplates("next_template_to_create", {
                  area: missingCoverage.label,
                })}
              </p>
            )}
            {missingCoverage === undefined && templateCount > 0 && (
              <p className="text-xs text-zinc-400">
                {tTemplates("coverage_complete")}
              </p>
            )}
            {templateCount === 0 && templateStatsLoadError !== true && (
              <p className="text-xs text-zinc-400">
                {tTemplates("template_system_empty_hint")}
              </p>
            )}
            {templateStatsLoadError === true && (
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs text-amber-400">
                  {tTemplates("load_templates_failed")}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void loadTemplateStats()}
                  className="h-7 px-2 text-xs text-amber-400 hover:text-amber-300"
                >
                  {tTemplates("retry")}
                </Button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:self-start">
            <Button
              variant="outline"
              onClick={() => setTemplateManagerOpen(true)}
              className="gap-2"
            >
              <FileText className="h-4 w-4" />
              {templateCount > 0
                ? tTemplates("manage_templates")
                : tTemplates("create_template")}
            </Button>
          </div>
        </div>

        {(templateStatsLoadError !== true || templateCount > 0) && (
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {templateCoverage.map((coverageItem) => (
              <div
                key={`${coverageItem.key}-panel`}
                className={cn(
                  "rounded-xl border border-orange-500/60 p-3",
                  coverageItem.ready === true
                    ? "bg-emerald-500/5"
                    : "bg-rose-500/5",
                )}
              >
                <p className="text-sm font-medium text-white">
                  {coverageItem.label}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  {coverageItem.ready === true
                    ? tTemplates("coverage_panel_ready")
                    : tTemplates("coverage_panel_missing")}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recovery Actions */}
      {(stats?.averageRating ?? 5) < 4.0 && recoveryActions.length > 0 && (
        <RecoveryActions
          actions={recoveryActions}
          onActionClick={(action) => {
            if (action.id === "reply-negative") {
              setFilter("negative");
              setSortBy("pending_first");
            } else if (
              action.id === "fix-issue" &&
              (action.topic ?? "").trim() !== ""
            ) {
              setSelectedIssue({
                topic: action.topic as string,
                count:
                  action.count !== null &&
                  action.count !== undefined &&
                  !Number.isNaN(action.count)
                    ? action.count
                    : 1,
              });
              setViewPlanDialogOpen(true);
            } else if (action.id === "get-reviews") {
              setReviewLinkDialogOpen(true);
            }
          }}
        />
      )}

      {/* MAIN CONTENT: Reviews List */}
      <div>
        <div>
          <div className="bg-zinc-900/30 border rounded-xl overflow-hidden">
            {/* Header with filters */}
            <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <h3 className="text-white font-semibold">{t("all_reviews")}</h3>
                {showRepliesMeter && (
                  <span className="text-xs text-zinc-400">
                    {tPlan("usage_meter", {
                      used: repliesUsed,
                      limit: repliesLimit,
                    })}
                  </span>
                )}

                <div
                  className="flex bg-zinc-800/50 rounded-lg p-0.5"
                  role="tablist"
                  aria-label={t("review_filters")}
                >
                  {(["all", "pending", "replied", "negative"] as const).map(
                    (f) => {
                      const label =
                        f === "all"
                          ? t("filter_all_label")
                          : f === "pending"
                            ? t("filter_pending_label")
                            : f === "replied"
                              ? t("filter_replied_label")
                              : t("filter_negative_label");
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setFilter(f)}
                          role="tab"
                          aria-selected={filter === f}
                          aria-label={label}
                          className={cn(
                            "px-3 py-1 text-[10px] font-medium rounded-md transition-colors",
                            filter === f
                              ? "bg-zinc-700 text-white"
                              : "text-zinc-400 hover:text-white",
                          )}
                        >
                          {f === "negative" && (
                            <span
                              className="w-1 h-1 bg-red-400 rounded-full inline-block mr-1"
                              aria-hidden="true"
                            />
                          )}
                          {f === "all"
                            ? t("all")
                            : f === "pending"
                              ? t("pending")
                              : f === "replied"
                                ? t("replied")
                                : t("negative_stars")}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant={selectionMode ? "default" : "outline"}
                  size="sm"
                  onClick={() =>
                    setSelectionMode(selectionMode === true ? false : true)
                  }
                  className={cn(
                    "text-xs gap-1",
                    selectionMode
                      ? "border-orange-500 bg-primary text-black"
                      : "border-orange-500/60 text-zinc-300 hover:border-orange-500 hover:bg-orange-500/10",
                  )}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  {t("select")}
                </Button>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    placeholder={t("search")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-32 bg-zinc-800/50 border-orange-500/60 rounded-lg pl-8 pr-3 py-1.5 text-[11px] text-white placeholder-zinc-500"
                  />
                </div>

                {/* Sort Dropdown */}
                <Select
                  value={sortBy}
                  onValueChange={(v) => setSortBy(v as SortBy)}
                >
                  <SelectTrigger className="w-[140px] h-8 bg-zinc-800/50 border-orange-500/60 text-[11px] text-zinc-300">
                    <ArrowUpDown className="w-3 h-3 mr-1.5 text-zinc-500" />
                    <SelectValue placeholder={t("sort_by")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date_desc" className="text-xs">
                      {t("sort_date_newest")}
                    </SelectItem>
                    <SelectItem value="date_asc" className="text-xs">
                      {t("sort_date_oldest")}
                    </SelectItem>
                    <SelectItem value="rating_desc" className="text-xs">
                      {t("sort_rating_high")}
                    </SelectItem>
                    <SelectItem value="rating_asc" className="text-xs">
                      {t("sort_rating_low")}
                    </SelectItem>
                    <SelectItem value="pending_first" className="text-xs">
                      {t("sort_pending_first")}
                    </SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReviewLinkDialogOpen(true)}
                  className="text-xs gap-1 border-orange-500/60 text-zinc-300 hover:text-white hover:border-orange-500 hover:bg-orange-500/10"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  {t("get_reviews_btn")}
                </Button>
              </div>
            </div>

            {/* Selected Reviews Bar */}
            {selectionMode && (
              <div className="px-5 py-3 border-b border-white/5 bg-primary/5">
                {selectedReviews.length > 0 ? (
                  <SelectedReviewsBar
                    selectedReviews={selectedReviews}
                    onRemove={deselectReview}
                    onClearAll={clearSelectedReviews}
                  />
                ) : (
                  <p className="text-xs text-zinc-400">
                    {t("click_reviews_to_select")}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 mt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs border-orange-500/60 text-zinc-300 hover:border-orange-500 hover:bg-orange-500/10"
                    onClick={selectAllUnreplied}
                  >
                    {t("select_all_unreplied")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs border-orange-500/60 text-zinc-300 hover:border-orange-500 hover:bg-orange-500/10"
                    onClick={selectAllWithDrafts}
                  >
                    {t("select_all_with_drafts")}
                  </Button>
                  {selectedReviews.length > 0 && (
                    <Button
                      size="sm"
                      className="text-xs bg-primary hover:bg-primary/80"
                      onClick={() => void handleBatchGenerateReplies()}
                      disabled={isBatchGenerating || isBatchPublishing}
                    >
                      {isBatchGenerating ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                          {t("generating")}
                        </>
                      ) : (
                        t("generate_replies_all")
                      )}
                    </Button>
                  )}
                  {selectedDraftReviews.length > 0 && (
                    <Button
                      size="sm"
                      className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium gap-1.5"
                      onClick={() => setPublishConfirmOpen(true)}
                      disabled={isBatchGenerating || isBatchPublishing}
                    >
                      {isBatchPublishing ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          {t("publishing_drafts_progress", {
                            current: publishProgress.current,
                            total: publishProgress.total,
                          })}
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          {t("publish_n_drafts", {
                            count: selectedDraftReviews.length,
                          })}
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Reviews List */}
            <div className="divide-y divide-white/5">
              {error !== null &&
                error !== undefined &&
                (error ?? "") !== "" && (
                  <div className="p-6 bg-red-500/10 border-b border-red-500/20">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-red-400">
                        <AlertCircle className="h-5 w-5 flex-shrink-0" />
                        <div>
                          <p className="font-medium">
                            {t("failed_load_reviews")}
                          </p>
                          <p className="text-sm text-red-400/70">{error}</p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={refresh}
                        className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        {t("retry")}
                      </Button>
                    </div>
                  </div>
                )}

              {reviews.length > 0 ? (
                <InfiniteList
                  hasMore={hasMore}
                  isFetching={isFetching}
                  fetchNextPage={fetchNextPage}
                  loadingIndicator={
                    <div className="flex items-center justify-center gap-2 py-4 text-zinc-400">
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
                            "bg-red-500/5 border-l-2 border-red-500",
                        )}
                      >
                        <ReviewCardNew
                          review={{
                            id: review.id,
                            locationId: locationId,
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
                          onGenerateAIReply={() => handleGenerateAI(review)}
                          onWriteReply={() => handleWriteReply(review)}
                          onEditReply={() => handleEditReply(review)}
                          repliesRemaining={aiRepliesRemaining}
                        />
                      </div>
                    );
                  })}
                </InfiniteList>
              ) : isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <div className="p-8">
                  <EmptyState
                    icon={Search}
                    title={t("no_reviews_found")}
                    description={
                      (debouncedSearch ?? "") !== "" || filter !== "all"
                        ? t("adjust_filters")
                        : t("reviews_appear_here")
                    }
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* AI Reply Dialog */}
      {selectedReview && aiReplyDialogOpen && (
        <DynamicAIReplyDialog
          open={aiReplyDialogOpen}
          onOpenChange={(open) => {
            setAiReplyDialogOpen(open);
            if (open === false) {
              setSelectedReview(null);
              setExistingReply(null);
            }
          }}
          review={selectedReview}
          locationName={
            (locationData?.name ?? "") !== ""
              ? (locationData?.name ?? "")
              : "Your Business"
          }
          locationId={locationId}
          existingReply={existingReply}
          initialComposerMode={replyDialogInitialMode}
          onSuccess={handleReplySuccess}
          onManageTemplates={() => setTemplateManagerOpen(true)}
        />
      )}

      {templateManagerOpen && (
        <DynamicTemplateManagerDialog
          open={templateManagerOpen}
          onOpenChange={(dialogOpen) => {
            setTemplateManagerOpen(dialogOpen);
            if (dialogOpen === false) {
              void loadTemplateStats();
            }
          }}
          locationId={locationId}
        />
      )}

      {/* GET REVIEW LINK DIALOG */}
      {reviewLinkDialogOpen && (
        <DynamicGetReviewLinkDialog
          open={reviewLinkDialogOpen}
          onOpenChange={setReviewLinkDialogOpen}
          locationName={
            (locationData?.name ?? "").trim() !== ""
              ? (locationData?.name as string)
              : "Your Business"
          }
          placeId={locationData?.placeId}
          mapsUri={locationData?.mapsUri}
          logoUrl={locationData?.logoUrl}
        />
      )}

      {/* VIEW IMPROVEMENT PLAN DIALOG */}
      {selectedIssue !== undefined &&
        selectedIssue !== null &&
        viewPlanDialogOpen && (
          <DynamicViewPlanDialog
            open={viewPlanDialogOpen}
            onOpenChange={(open) => {
              setViewPlanDialogOpen(open);
              if (open === false) {
                setSelectedIssue(null);
              }
            }}
            locationId={locationId}
            issue={selectedIssue}
            onFilterNegative={() => setFilter("negative")}
          />
        )}

      {/* BATCH PUBLISH CONFIRM DIALOG */}
      <Dialog
        open={publishConfirmOpen}
        onOpenChange={(open) => {
          if (!isBatchPublishing) {
            setPublishConfirmOpen(open);
          }
        }}
      >
        <DialogContent className="sm:max-w-[480px] bg-zinc-950 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-white">
              {t("publish_drafts_dialog_title")}
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-sm mt-1">
              {t("publish_drafts_dialog_desc", {
                count: selectedDraftReviews.length,
              })}
            </DialogDescription>
          </DialogHeader>

          <div className="py-3 space-y-3">
            <Alert className="border-amber-500/30 bg-amber-500/10 text-amber-300">
              <AlertCircle className="h-4 w-4 text-amber-400" />
              <AlertDescription className="text-xs text-amber-200">
                {t("publish_drafts_public_warning")}
              </AlertDescription>
            </Alert>

            {isBatchPublishing && (
              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>
                    {t("publishing_drafts_progress", {
                      current: publishProgress.current,
                      total: publishProgress.total,
                    })}
                  </span>
                  <span>
                    {publishProgress.total > 0
                      ? Math.round(
                          (publishProgress.current / publishProgress.total) *
                            100,
                        )
                      : 0}
                    %
                  </span>
                </div>
                <Progress
                  value={
                    publishProgress.total > 0
                      ? (publishProgress.current / publishProgress.total) * 100
                      : 0
                  }
                  className="h-2"
                />
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="ghost"
              onClick={() => setPublishConfirmOpen(false)}
              disabled={isBatchPublishing}
              className="text-zinc-400 hover:text-white"
            >
              {t("cancel")}
            </Button>
            <Button
              onClick={() => void handleBatchPublishDrafts()}
              disabled={isBatchPublishing || selectedDraftReviews.length === 0}
              className="bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              {isBatchPublishing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t("publishing_drafts_progress", {
                    current: publishProgress.current,
                    total: publishProgress.total,
                  })}
                </>
              ) : (
                t("publish_drafts_confirm_btn")
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
