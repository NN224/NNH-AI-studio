"use client";

import type React from "react";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Search,
  Loader2,
  CheckSquare,
  RefreshCw,
  AlertCircle,
  QrCode,
  Zap,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { EmptyState, PageSkeleton } from "@/components/locations/shared";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ReviewCardNew } from "@/components/reviews/review-card-new";
import { AIReplyDialog } from "@/components/reviews/ai-reply-dialog";
import { InfiniteList } from "@/components/ui/infinite-list";
import type { SelectedReview } from "@/lib/types/reviews";
import { logWarn } from "@/lib/logger";

// New components for Rating Recovery design
import { RatingRecoveryHero } from "@/components/reviews/rating-recovery-hero";
import {
  RecoveryActions,
  generateRecoveryActions,
} from "@/components/reviews/recovery-actions";
import type { ReviewTopic } from "@/components/reviews/review-insights-sidebar";
import { useAutoReplyState } from "@/components/reviews/auto-reply-settings-dialog";
import { SelectedReviewsBar } from "@/components/reviews/selected-reviews-bar";
import { GetReviewLinkDialog } from "@/components/reviews/get-review-link-dialog";
import { ViewPlanDialog } from "@/components/reviews/view-plan-dialog";
import { getLocationAction } from "@/app/actions/locations";
import {
  getReviewTopicsAction,
  getPatternSummaryAction,
  getUnaddressedComplaintsAction,
} from "@/app/actions/review-patterns";
import {
  triggerBatchReplyAction,
  getReviewsPageAction,
} from "@/app/actions/reviews";
import { getSubscriptionStatus } from "@/app/actions/subscription";
import { logError } from "@/lib/logger";

// New insight components
import { TopicsCard, type TopicItem } from "@/components/reviews/topics-card";
import { PositivePerformanceCard } from "@/components/reviews/positive-performance-card";

// ============================================================================
// Types
// ============================================================================

interface Review {
  id: string;
  reviewerName: string;
  reviewerPhotoUrl?: string | null;
  starRating: number;
  comment: string | null;
  createTime: string;
  updateTime: string;
  reply?: string | null; // Fixed: reply is stored as plain string in database, not object
}

interface _ReviewsResponse {
  reviews: Review[];
  totalCount: number;
  filteredCount: number;
  averageRating: number;
  pendingCount: number;
  repliedCount: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

interface Stats {
  totalCount: number;
  averageRating: number;
  pendingCount: number;
  repliedCount: number;
}

// ============================================================================
// Custom Hook for Infinite Reviews
// ============================================================================

function useInfiniteReviews(
  locationId: string,
  filter: "all" | "pending" | "replied" | "negative",
  searchQuery: string,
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
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const prevFilterRef = useRef(filter);
  const prevSearchRef = useRef(searchQuery);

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
        });

        if (!result.success || !result.data) {
          const errorMessage =
            (result.error ?? "") !== ""
              ? (result.error ?? "")
              : "Failed to fetch reviews";
          // Check if it's a FeatureNotAvailableError (AI feature requires upgrade)
          const isFeatureError =
            errorMessage.includes("Upgrade to Starter") ||
            errorMessage.includes("AI_NOT_AVAILABLE") ||
            result.code === "AI_NOT_AVAILABLE";

          if (isFeatureError) {
            // Handle gracefully - reviews page should still work without AI features
            logWarn(
              "AI features require upgrade - reviews page available in basic mode",
            );
            // Show empty state with upgrade prompt instead of throwing error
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

        setReviews((prev) =>
          reset
            ? (data.reviews as unknown as Review[])
            : [...prev, ...(data.reviews as unknown as Review[])],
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
    [locationId, filter, searchQuery, isFetching, page],
  );

  useEffect(() => {
    setIsLoading(true);
    setReviews([]);
    setPage(1);
    setHasMore(true);
    void fetchReviews(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationId]);

  useEffect(() => {
    if (
      prevFilterRef.current !== filter ||
      prevSearchRef.current !== searchQuery
    ) {
      prevFilterRef.current = filter;
      prevSearchRef.current = searchQuery;

      setIsLoading(true);
      setReviews([]);
      setPage(1);
      setHasMore(true);
      void fetchReviews(1, true);
    }
  }, [filter, searchQuery, fetchReviews]);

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

export default function LocationReviewsPage(): React.ReactElement {
  const t = useTranslations("reviews_page");
  const params = useParams();
  const _router = useRouter();
  const locationId = params.id as string;

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filter, setFilter] = useState<
    "all" | "pending" | "replied" | "negative"
  >("all");
  const [aiReplyDialogOpen, setAiReplyDialogOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedReview, setSelectedReview] = useState<{
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  } | null>(null);
  const [existingReply, setExistingReply] = useState<string | null>(null);

  // Get Review Link Dialog
  const [reviewLinkDialogOpen, setReviewLinkDialogOpen] = useState(false);
  const [locationData, setLocationData] = useState<{
    name: string;
    placeId?: string | null;
    mapsUri?: string | null;
    logoUrl?: string | null;
  } | null>(null);

  // View Plan Dialog
  const [viewPlanDialogOpen, setViewPlanDialogOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<{
    topic: string;
    count: number;
    impact: number;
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

  // AI access based on subscription plan
  const [canUseAI, setCanUseAI] = useState(false);

  // Auto-reply state (integrated in hero)
  const autoReplyState = useAutoReplyState(locationId);

  // Local state for selected reviews (moved from agent-store)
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

  // Load subscription status to check AI access
  useEffect((): (() => void) | void => {
    async function loadSubscriptionStatus(): Promise<void> {
      try {
        const result = await getSubscriptionStatus({});
        if (
          result.success === true &&
          result.data !== undefined &&
          result.data !== null
        ) {
          setCanUseAI(result.data.canUseAI);
        }
      } catch (error) {
        logError("Failed to load subscription status:", error);
        setCanUseAI(false);
      }
    }
    void loadSubscriptionStatus();
  }, []);

  // Load location data for review link/poster
  useEffect((): (() => void) | void => {
    async function loadLocationData(): Promise<void> {
      try {
        const result = await getLocationAction({ locationId });
        if (result?.data?.location) {
          const loc = result.data.location;
          const metadata = loc.metadata as {
            placeId?: string | null;
            mapsUri?: string | null;
            logoUrl?: string | null;
          } | null;
          setLocationData({
            name: loc.locationName,
            placeId: metadata?.placeId,
            mapsUri: metadata?.mapsUri,
            logoUrl: metadata?.logoUrl,
          });
        }
      } catch (error) {
        logError("Failed to load location data:", error);
      }
    }
    void loadLocationData();
  }, [locationId]);

  // Load review topics from pattern analysis
  useEffect((): (() => void) | void => {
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
          // Check if it's a FeatureNotAvailableError (AI feature requires upgrade)
          const isFeatureError =
            result.error.includes("Upgrade to Starter") ||
            result.error.includes("AI_NOT_AVAILABLE") ||
            result.code === "AI_NOT_AVAILABLE";

          if (isFeatureError) {
            // Silently handle - topics are optional, page should still work
            // User can still view reviews without AI insights
            logWarn("AI features require upgrade - review topics unavailable");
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
    void loadTopics();
  }, [locationId]);

  // Load pattern summary, unaddressed complaints, and sentiment data
  useEffect((): (() => void) | void => {
    async function loadPatternData(): Promise<void> {
      try {
        // Fetch pattern summary and unaddressed complaints in parallel
        const [summaryResult, complaintsResult] = await Promise.all([
          getPatternSummaryAction({ locationId }),
          getUnaddressedComplaintsAction({ locationId, limit: 5 }),
        ]);

        if (summaryResult.success && summaryResult.data) {
          setPatternSummary(summaryResult.data);
        }

        if (complaintsResult.success && complaintsResult.data) {
          setUnaddressedComplaints(complaintsResult.data);
        }
      } catch {
        // Silently fail - these are optional enhancements
      }
    }
    void loadPatternData();
  }, [locationId]);

  // Clear selection when leaving selection mode
  useEffect(() => {
    if (!selectionMode) {
      clearSelectedReviews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionMode]);

  const {
    reviews,
    stats,
    isLoading,
    isFetching,
    hasMore,
    error,
    fetchNextPage,
    refresh,
  } = useInfiniteReviews(locationId, filter, debouncedSearch);

  // Select all unreplied reviews in one click
  const selectAllUnreplied = useCallback(() => {
    const unreplied: SelectedReview[] = reviews
      .filter((r) => (r.reply ?? "") === "")
      .map((r) => ({
        id: r.id,
        reviewerName: r.reviewerName,
        starRating: r.starRating,
        comment: r.comment ?? null,
        isReplied: Boolean(r.reply),
      }));
    setSelectedReviews(unreplied);
    if (selectionMode === false) setSelectionMode(true);
  }, [reviews, selectionMode]);

  const handleGenerateAI = (review: Review): void => {
    setSelectedReview({
      id: review.id,
      locationId: locationId,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
    });
    setExistingReply(null);
    setAiReplyDialogOpen(true);
  };

  const handleEditReply = (review: Review): void => {
    setSelectedReview({
      id: review.id,
      locationId: locationId,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
    });
    setExistingReply(review.reply ?? null);
    setAiReplyDialogOpen(true);
  };

  const handleReplySuccess = (): void => {
    // Toast is already shown by ai-reply-dialog via useServerAction successMessage
    refresh();
  };

  // Cache handlers by review ID to ensure stability across renders
  const handlerCacheRef = useRef<Map<string, (selected: boolean) => void>>(
    new Map(),
  );

  // Clear cache when reviews list changes significantly
  useEffect(() => {
    const currentIds = new Set(reviews.map((r) => r.id));
    const cachedIds = new Set(handlerCacheRef.current.keys());

    // Remove stale entries
    for (const id of cachedIds) {
      if (!currentIds.has(id)) {
        handlerCacheRef.current.delete(id);
      }
    }
  }, [reviews]);

  // Memoized handler factory that returns stable cached handlers
  const getReviewSelectionHandler = useCallback(
    (review: Review): ((selected: boolean) => void) => {
      // Check cache first
      const cached = handlerCacheRef.current.get(review.id);
      if (cached) return cached;

      // Create new handler
      const handler = (_selected: boolean): void => {
        const selectedReview: SelectedReview = {
          id: review.id,
          reviewerName: review.reviewerName,
          starRating: review.starRating,
          comment: review.comment,
          isReplied: Boolean(review.reply),
        };
        toggleReviewSelection(selectedReview);
      };

      // Cache it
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

    // Filter to only unreplied reviews
    const unrepliedReviewIds = selectedReviews
      .filter((r) => !r.isReplied)
      .map((r) => r.id);

    if (unrepliedReviewIds.length === 0) {
      toast.info(t("all_have_replies"));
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
        // Clear selection and refresh after a delay to allow background processing
        clearSelectedReviews();
        setSelectionMode(false);
        // Schedule a refresh after a few seconds to show updated drafts
        setTimeout(() => {
          refresh();
        }, 3000);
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

  // Calculate rating distribution and insights (memoized)
  const ratingDistribution = useMemo(() => {
    return reviews.reduce(
      (acc, r) => {
        acc[r.starRating as 1 | 2 | 3 | 4 | 5]++;
        return acc;
      },
      { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    );
  }, [reviews]);

  // Note: hurtingTopics and helpingTopics are now fetched via useEffect from pattern analysis

  // Count unreplied negative reviews (1-2 stars without reply)
  const unrepliedNegativeCount = useMemo(() => {
    return reviews.filter((r) => r.starRating <= 2 && (r.reply ?? "") === "")
      .length;
  }, [reviews]);

  // Calculate rating change this month vs last month
  const ratingChangeThisMonth = useMemo(() => {
    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // Reviews from this month
    const thisMonthReviews = reviews.filter((r) => {
      const date = new Date(r.createTime);
      return date >= startOfThisMonth;
    });

    // Reviews from last month
    const lastMonthReviews = reviews.filter((r) => {
      const date = new Date(r.createTime);
      return date >= startOfLastMonth && date <= endOfLastMonth;
    });

    // Calculate averages
    const thisMonthAvg =
      thisMonthReviews.length > 0
        ? thisMonthReviews.reduce((sum, r) => sum + r.starRating, 0) /
          thisMonthReviews.length
        : null;

    const lastMonthAvg =
      lastMonthReviews.length > 0
        ? lastMonthReviews.reduce((sum, r) => sum + r.starRating, 0) /
          lastMonthReviews.length
        : null;

    // Return difference (positive = improvement, negative = decline)
    if (thisMonthAvg !== null && lastMonthAvg !== null) {
      return Number((thisMonthAvg - lastMonthAvg).toFixed(1));
    }

    return 0; // Not enough data
  }, [reviews]);

  // Generate recovery actions (memoized)
  // Use unaddressedComplaints (from getUnaddressedComplaintsAction) for top issue
  // as it specifically returns issues that haven't been addressed yet
  const recoveryActions = useMemo(() => {
    // Prefer unaddressed complaints over general hurting topics
    const topIssue =
      unaddressedComplaints.length > 0
        ? {
            topic: unaddressedComplaints[0].displayName,
            count: unaddressedComplaints[0].occurrenceCount,
          }
        : hurtingTopics.length > 0
          ? { topic: hurtingTopics[0].name, count: hurtingTopics[0].count }
          : undefined;

    return generateRecoveryActions({
      pendingCount: unrepliedNegativeCount, // Use unreplied negative reviews count
      totalReviews: stats?.totalCount ?? 0,
      currentRating: stats?.averageRating ?? 0,
      topIssue,
    });
  }, [stats, hurtingTopics, unaddressedComplaints, unrepliedNegativeCount]);

  // Reply rate calculation
  const replyRate =
    stats?.totalCount !== null &&
    stats?.totalCount !== undefined &&
    stats.totalCount > 0
      ? Math.round(((stats.repliedCount ?? 0) / stats.totalCount) * 100)
      : 100;

  // Prepare positive topics for TopicsCard (What's Helping You)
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

  // Prepare negative topics for TopicsCard (hurting topics for the grid)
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

  if (isLoading && reviews.length === 0) return <PageSkeleton />;

  return (
    <div className="p-6 space-y-6">
      {/* ═══════════════════════════════════════════════════════
            TOP ROW: RATING HERO + AUTO-REPLY CARD
        ═══════════════════════════════════════════════════════ */}
      <div className="flex gap-4 flex-col lg:flex-row lg:items-start">
        {/* Rating Hero */}
        <RatingRecoveryHero
          currentRating={stats?.averageRating ?? 0}
          totalReviews={stats?.totalCount ?? 0}
          replyRate={replyRate}
          ratingChange={ratingChangeThisMonth}
          ratingDistribution={ratingDistribution}
          patternSummary={patternSummary}
        />
      </div>

      {/* ═══════════════════════════════════════════════════════
            RECOVERY ACTIONS / POSITIVE PERFORMANCE
        ═══════════════════════════════════════════════════════ */}
      {(stats?.averageRating ?? 5) < 4.0 ? (
        <RecoveryActions
          actions={recoveryActions}
          onActionClick={(action) => {
            if (action.id === "reply-negative") {
              setFilter("pending");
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
                impact: action.impact,
              });
              setViewPlanDialogOpen(true);
            } else if (action.id === "get-reviews") {
              setReviewLinkDialogOpen(true);
            }
          }}
        />
      ) : (
        <PositivePerformanceCard
          currentRating={stats?.averageRating ?? 0}
          totalReviews={stats?.totalCount ?? 0}
          replyRate={replyRate}
          ratingChange={ratingChangeThisMonth}
        />
      )}

      {/* ═══════════════════════════════════════════════════════
            INSIGHTS GRID (What's Hurting + What's Helping)
        ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* What's Hurting You - with Get Plan button */}
        <TopicsCard
          topics={negativeTopic}
          isLoading={isLoadingTopics}
          variant="negative"
          onGetPlan={(topic) => {
            setSelectedIssue({
              topic: topic.name,
              count: topic.count,
              impact: (topic.count / (stats?.totalCount ?? 1)) * 100,
            });
            setViewPlanDialogOpen(true);
          }}
        />

        {/* What's Helping You */}
        <TopicsCard
          topics={positiveTopic}
          isLoading={isLoadingTopics}
          variant="positive"
        />
      </div>

      {/* ═══════════════════════════════════════════════════════
            AUTO-REPLY SETTINGS (Always Visible)
        ═══════════════════════════════════════════════════════ */}
      <div
        className={cn(
          "flex items-center justify-between gap-4 p-4 rounded-xl border transition-colors",
          autoReplyState.enabled
            ? "bg-emerald-500/10 border-emerald-500/30"
            : "bg-zinc-900/30 border-white/10",
        )}
      >
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center",
              autoReplyState.enabled
                ? "bg-emerald-500/20 text-emerald-400"
                : "bg-zinc-700 text-zinc-400",
            )}
          >
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-medium text-white">
              {t("auto_reply_title")}
            </p>
            <p className="text-xs text-zinc-400">
              {autoReplyState.enabled
                ? t("auto_reply_enabled_desc")
                : t("auto_reply_disabled_desc")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Scope Options - Always visible when enabled */}
          {autoReplyState.enabled && (
            <div className="flex items-center gap-1 bg-zinc-800/50 rounded-lg p-1">
              <button
                onClick={() => void autoReplyState.changeScope("all")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                  autoReplyState.scope === "all"
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "text-zinc-400 hover:text-white",
                )}
              >
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className="w-2 h-2 fill-amber-400 text-amber-400"
                    />
                  ))}
                </div>
                {t("scope_all")}
              </button>
              <button
                onClick={() => void autoReplyState.changeScope("positive_only")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                  autoReplyState.scope === "positive_only" ||
                    !autoReplyState.scope
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "text-zinc-400 hover:text-white",
                )}
              >
                <div className="flex gap-0.5">
                  {[4, 5].map((s) => (
                    <Star
                      key={s}
                      className="w-2 h-2 fill-emerald-400 text-emerald-400"
                    />
                  ))}
                </div>
                {t("scope_positive")}
              </button>
              <button
                onClick={() => void autoReplyState.changeScope("negative_only")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                  autoReplyState.scope === "negative_only"
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "text-zinc-400 hover:text-white",
                )}
              >
                <div className="flex gap-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className="w-2 h-2 fill-red-400 text-red-400"
                    />
                  ))}
                </div>
                {t("scope_negative")}
              </button>
            </div>
          )}

          {/* Toggle */}
          <Switch
            checked={autoReplyState.enabled}
            onCheckedChange={(enabled) =>
              void autoReplyState.toggleEnabled(enabled)
            }
            disabled={autoReplyState.isLoading || autoReplyState.isSaving}
          />
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
            MAIN CONTENT: Reviews List
        ═══════════════════════════════════════════════════════ */}
      <div>
        {/* Reviews List Section */}
        <div>
          <div className="bg-zinc-900/30 border border-white/10 rounded-xl overflow-hidden">
            {/* Header with filters */}
            <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <h3 className="text-white font-semibold">{t("all_reviews")}</h3>

                {/* Filter Pills */}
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
                {/* Selection Mode Toggle */}
                <Button
                  variant={selectionMode ? "default" : "outline"}
                  size="sm"
                  onClick={() =>
                    setSelectionMode(selectionMode === true ? false : true)
                  }
                  className={cn(
                    "text-xs gap-1",
                    selectionMode
                      ? "bg-primary text-black"
                      : "border-white/10 text-zinc-400",
                  )}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  {t("select")}
                </Button>

                {/* Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    placeholder={t("search")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-32 bg-zinc-800/50 border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-[11px] text-white placeholder-zinc-500"
                  />
                </div>

                {/* Get Review Link / QR Poster Button */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReviewLinkDialogOpen(true)}
                  className="text-xs gap-1 border-white/10 text-zinc-400 hover:text-white hover:border-orange-500/50 hover:bg-orange-500/10"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  {t("get_reviews_btn")}
                </Button>
              </div>
            </div>

            {/* Selected Reviews Bar (when in selection mode) */}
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
                <div className="flex gap-2 mt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs border-white/10 text-zinc-300"
                    onClick={selectAllUnreplied}
                  >
                    {t("select_all_unreplied")}
                  </Button>
                  {selectedReviews.length > 0 && (
                    <Button
                      size="sm"
                      className="text-xs bg-primary hover:bg-primary/80"
                      onClick={() => void handleBatchGenerateReplies()}
                      disabled={isBatchGenerating}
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
                </div>
              </div>
            )}

            {/* Reviews List */}
            <div className="divide-y divide-white/5">
              {/* Error State */}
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
                      review.starRating <= 2 && (review.reply ?? "") === "";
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
                            isReplied: Boolean(review.reply),
                            reviewDate: new Date(review.createTime),
                          }}
                          compact={true}
                          selectable={selectionMode}
                          isSelected={selectedReviewIds.has(review.id)}
                          onSelectionChange={getReviewSelectionHandler(review)}
                          onGenerateAIReply={() => handleGenerateAI(review)}
                          onWriteReply={() => handleGenerateAI(review)}
                          onEditReply={() => handleEditReply(review)}
                          canUseAI={canUseAI}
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

      {/* ═══════════════════════════════════════════════════════
            AI Reply Dialog
        ═══════════════════════════════════════════════════════ */}
      {selectedReview && (
        <AIReplyDialog
          open={aiReplyDialogOpen}
          onOpenChange={setAiReplyDialogOpen}
          review={selectedReview}
          locationName={
            (locationData?.name ?? "") !== ""
              ? (locationData?.name ?? "")
              : "Your Business"
          }
          locationId={locationId}
          existingReply={existingReply}
          onSuccess={handleReplySuccess}
        />
      )}

      {/* ═══════════════════════════════════════════════════════
            GET REVIEW LINK / POSTER DIALOG
        ═══════════════════════════════════════════════════════ */}
      <GetReviewLinkDialog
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

      {/* ═══════════════════════════════════════════════════════
            VIEW IMPROVEMENT PLAN DIALOG
        ═══════════════════════════════════════════════════════ */}
      {selectedIssue !== undefined && selectedIssue !== null && (
        <ViewPlanDialog
          open={viewPlanDialogOpen}
          onOpenChange={setViewPlanDialogOpen}
          locationId={locationId}
          issue={selectedIssue}
          onFilterNegative={() => setFilter("negative")}
        />
      )}
    </div>
  );
}
