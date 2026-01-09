"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useParams } from "next/navigation";
import {
  Search,
  Loader2,
  MessageSquare,
  CheckSquare,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { EmptyState, PageSkeleton } from "@/components/locations/shared";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ReviewCardNew } from "@/components/reviews/review-card-new";
import { AIReplyDialog } from "@/components/reviews/ai-reply-dialog";
import {
  AutoReplySettings,
  type AutoReplySettingsFormValues,
} from "@/components/reviews/auto-reply-settings";
import { InfiniteList } from "@/components/ui/infinite-list";
import {
  getLocationSettingsAction,
  saveLocationSettingsAction,
} from "@/app/actions/location-settings";
import type { LocationSettings } from "@/lib/db/schema";
import { ContextProvider } from "@/components/agent/context-provider";
import type { ReviewsContextData } from "@/lib/store/agent-store";
import { useAgentStore, type SelectedReview } from "@/lib/store/agent-store";

// New components for Rating Recovery design
import { RatingRecoveryHero } from "@/components/reviews/rating-recovery-hero";
import {
  RecoveryActions,
  generateRecoveryActions,
} from "@/components/reviews/recovery-actions";
import {
  ReviewInsightsSidebar,
  type ReviewTopic,
} from "@/components/reviews/review-insights-sidebar";
import { SelectedReviewsBar } from "@/components/reviews/selected-reviews-bar";
import { GetReviewLinkDialog } from "@/components/reviews/get-review-link-dialog";
import { ViewPlanDialog } from "@/components/reviews/view-plan-dialog";
import { getLocationAction } from "@/app/actions/locations";
import { getReviewTopicsAction } from "@/app/actions/review-patterns";
import {
  triggerBatchReplyAction,
  getReviewsPageAction,
} from "@/app/actions/reviews";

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
  reply?: {
    comment: string;
    updateTime: string;
  } | null;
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
// Default Auto-Reply Settings
// ============================================================================

const defaultAutoReplySettings: AutoReplySettingsFormValues = {
  enabled: false,
  rules: {
    fiveStar: {
      action: "auto" as const,
      tone: "grateful" as const,
      delay: "immediate" as const,
    },
    fourStar: {
      action: "auto" as const,
      tone: "professional" as const,
      delay: "1h" as const,
    },
    threeStar: {
      action: "manual" as const,
      notify: true,
    },
    negative: {
      action: "manual" as const,
      notifyEmail: true,
    },
  },
};

const normalizeAutoReplySettings = (
  settings?: LocationSettings | null,
): AutoReplySettingsFormValues => {
  const source = settings?.autoReply;

  return {
    enabled: source?.enabled ?? defaultAutoReplySettings.enabled,
    rules: {
      fiveStar: {
        action:
          source?.rules.fiveStar.action ??
          defaultAutoReplySettings.rules.fiveStar.action,
        tone:
          source?.rules.fiveStar.tone ??
          defaultAutoReplySettings.rules.fiveStar.tone,
        delay:
          source?.rules.fiveStar.delay ??
          defaultAutoReplySettings.rules.fiveStar.delay,
      },
      fourStar: {
        action:
          source?.rules.fourStar.action ??
          defaultAutoReplySettings.rules.fourStar.action,
        tone:
          source?.rules.fourStar.tone ??
          defaultAutoReplySettings.rules.fourStar.tone,
        delay:
          source?.rules.fourStar.delay ??
          defaultAutoReplySettings.rules.fourStar.delay,
      },
      threeStar: {
        action:
          source?.rules.threeStar.action ??
          defaultAutoReplySettings.rules.threeStar.action,
        notify:
          source?.rules.threeStar.notify ??
          defaultAutoReplySettings.rules.threeStar.notify,
      },
      negative: {
        action:
          source?.rules.negative.action ??
          defaultAutoReplySettings.rules.negative.action,
        notifyEmail:
          source?.rules.negative.notifyEmail ??
          defaultAutoReplySettings.rules.negative.notifyEmail,
      },
    },
  };
};

// ============================================================================
// Custom Hook for Infinite Reviews
// ============================================================================

function useInfiniteReviews(
  locationId: string,
  filter: "all" | "pending" | "replied" | "negative",
  searchQuery: string,
) {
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
          search: searchQuery.trim() || undefined,
        });

        if (!result.success || !result.data) {
          const errorMessage = result.error || "Failed to fetch reviews";
          // Check if it's a FeatureNotAvailableError (AI feature requires upgrade)
          const isFeatureError =
            errorMessage.includes("Upgrade to Starter") ||
            errorMessage.includes("AI_NOT_AVAILABLE") ||
            result.code === "AI_NOT_AVAILABLE";

          if (isFeatureError) {
            // Handle gracefully - reviews page should still work without AI features
            console.log(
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
          reset ? data.reviews : [...prev, ...data.reviews],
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
    fetchReviews(1, true);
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
      fetchReviews(1, true);
    }
  }, [filter, searchQuery, fetchReviews]);

  const fetchNextPage = useCallback(() => {
    if (!isFetching && hasMore) {
      fetchReviews(page + 1);
    }
  }, [fetchReviews, isFetching, hasMore, page]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setReviews([]);
    setPage(1);
    setHasMore(true);
    fetchReviews(1, true);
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

export default function LocationReviewsPage() {
  const t = useTranslations("reviews_page");
  const params = useParams();
  const locationId = params.id as string;

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filter, setFilter] = useState<
    "all" | "pending" | "replied" | "negative"
  >("all");
  const [aiReplyDialogOpen, setAiReplyDialogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [, setIsLoadingSettings] = useState(true);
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

  // Auto-reply settings
  const [autoReplySettings, setAutoReplySettings] =
    useState<AutoReplySettingsFormValues>(defaultAutoReplySettings);

  // Review topics (hurting/helping) from pattern analysis
  const [hurtingTopics, setHurtingTopics] = useState<ReviewTopic[]>([]);
  const [helpingTopics, setHelpingTopics] = useState<ReviewTopic[]>([]);
  const [isLoadingTopics, setIsLoadingTopics] = useState(true);

  // Batch reply generation state
  const [isBatchGenerating, setIsBatchGenerating] = useState(false);

  // Zustand store for selected reviews
  const {
    selectedReviews,
    toggleReviewSelection,
    clearSelectedReviews,
    deselectReview,
    open: openAgent,
    setPendingPrompt,
  } = useAgentStore();

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load auto-reply settings on mount
  useEffect(() => {
    async function loadSettings() {
      setIsLoadingSettings(true);
      try {
        const result = await getLocationSettingsAction(locationId);
        if (result.success && result.settings) {
          setAutoReplySettings(normalizeAutoReplySettings(result.settings));
        }
      } catch (error) {
        console.error("Failed to load settings:", error);
      } finally {
        setIsLoadingSettings(false);
      }
    }
    loadSettings();
  }, [locationId]);

  // Load location data for review link/poster
  useEffect(() => {
    async function loadLocationData() {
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
        console.error("Failed to load location data:", error);
      }
    }
    loadLocationData();
  }, [locationId]);

  // Load review topics from pattern analysis
  useEffect(() => {
    async function loadTopics() {
      setIsLoadingTopics(true);
      try {
        const result = await getReviewTopicsAction({ locationId });
        if (result.success && result.data) {
          setHurtingTopics(result.data.hurtingTopics);
          setHelpingTopics(result.data.helpingTopics);
        } else if (result.error) {
          // Check if it's a FeatureNotAvailableError (AI feature requires upgrade)
          const isFeatureError =
            result.error.includes("Upgrade to Starter") ||
            result.error.includes("AI_NOT_AVAILABLE") ||
            result.code === "AI_NOT_AVAILABLE";

          if (isFeatureError) {
            // Silently handle - topics are optional, page should still work
            // User can still view reviews without AI insights
            console.log(
              "AI features require upgrade - review topics unavailable",
            );
          } else {
            console.error("Failed to load review topics:", result.error);
          }
        }
      } catch (error) {
        console.error("Failed to load review topics:", error);
      } finally {
        setIsLoadingTopics(false);
      }
    }
    loadTopics();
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

  const handleGenerateAI = (review: Review) => {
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

  const handleEditReply = (review: Review) => {
    setSelectedReview({
      id: review.id,
      locationId: locationId,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
    });
    setExistingReply(review.reply?.comment ?? null);
    setAiReplyDialogOpen(true);
  };

  const handleReplySuccess = () => {
    toast.success(t("reply_posted"));
    refresh();
  };

  const handleSaveSettings = async (settings: AutoReplySettingsFormValues) => {
    const fullSettings: LocationSettings = {
      autoReply: settings,
    };

    const result = await saveLocationSettingsAction(locationId, fullSettings);

    if (result.success) {
      setAutoReplySettings(settings);
      toast.success(
        settings.enabled ? t("auto_reply_enabled") : t("settings_saved"),
      );
    } else {
      toast.error(result.error || t("failed_save_settings"));
    }
  };

  const handleReviewSelection = (review: Review, _selected: boolean) => {
    const selectedReview: SelectedReview = {
      id: review.id,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
      isReplied: !!review.reply,
    };
    toggleReviewSelection(selectedReview);
  };

  const handleAskAIAboutSelected = () => {
    if (selectedReviews.length === 0) {
      toast.error(t("select_at_least_one"));
      return;
    }

    // Build a prompt with selected review details
    const reviewSummary = selectedReviews
      .map(
        (r) =>
          `- ${r.reviewerName} (${r.starRating}★): "${r.comment?.slice(0, 100) || t("no_comment")}..."`,
      )
      .join("\n");

    const prompt = `I've selected ${selectedReviews.length} reviews. Please analyze them and tell me:
1. What are the common themes or issues?
2. What's the overall sentiment?
3. Any recommendations for improvement?

Selected reviews:
${reviewSummary}`;

    // Set the pending prompt and open agent
    setPendingPrompt(prompt);
    openAgent();
  };

  const handleBatchGenerateReplies = async () => {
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

      if (result.success && result.data) {
        toast.success(result.data.message);
        // Clear selection and refresh after a delay to allow background processing
        clearSelectedReviews();
        setSelectionMode(false);
        // Schedule a refresh after a few seconds to show updated drafts
        setTimeout(() => {
          refresh();
        }, 3000);
      } else {
        toast.error(result.error || t("failed_batch_reply"));
      }
    } catch (error) {
      console.error("Batch reply error:", error);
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
    return reviews.filter((r) => r.starRating <= 2 && !r.reply).length;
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
  const recoveryActions = useMemo(() => {
    return generateRecoveryActions({
      pendingCount: unrepliedNegativeCount, // Use unreplied negative reviews count
      totalReviews: stats?.totalCount ?? 0,
      currentRating: stats?.averageRating ?? 0,
      topIssue:
        hurtingTopics.length > 0
          ? { topic: hurtingTopics[0].name, count: hurtingTopics[0].count }
          : undefined,
    });
  }, [stats, hurtingTopics, unrepliedNegativeCount]);

  // Reply rate calculation (memoized)
  const replyRate = useMemo(() => {
    return stats?.totalCount && stats.totalCount > 0
      ? Math.round(((stats.repliedCount ?? 0) / stats.totalCount) * 100)
      : 100;
  }, [stats]);

  // Prepare context data for AI sidebar (memoized)
  const contextData: ReviewsContextData = useMemo(
    () => ({
      reviews: reviews.map((review) => ({
        id: review.id,
        reviewerName: review.reviewerName,
        starRating: review.starRating,
        comment: review.comment,
        isReplied: !!review.reply,
        reviewDate: new Date(review.createTime),
      })),
      selectedReviews: selectedReviews.length > 0 ? selectedReviews : undefined,
      filters:
        filter !== "all"
          ? { isReplied: filter === "replied" ? true : false }
          : undefined,
    }),
    [reviews, filter, selectedReviews],
  );

  if (isLoading && reviews.length === 0) return <PageSkeleton />;

  return (
    <ContextProvider
      context={{
        pageType: "reviews",
        data: contextData,
        suggestedActions: [
          t("suggested_generate_reply"),
          t("suggested_analyze_sentiment"),
          t("suggested_identify_complaints"),
        ],
      }}
    >
      <div className="p-6 space-y-6">
        {/* ═══════════════════════════════════════════════════════
            RATING RECOVERY HERO
        ═══════════════════════════════════════════════════════ */}
        <RatingRecoveryHero
          currentRating={stats?.averageRating ?? 0}
          totalReviews={stats?.totalCount ?? 0}
          replyRate={replyRate}
          pendingCount={stats?.pendingCount ?? 0}
          ratingChange={ratingChangeThisMonth}
          ratingDistribution={ratingDistribution}
        />

        {/* ═══════════════════════════════════════════════════════
            RECOVERY ACTIONS
        ═══════════════════════════════════════════════════════ */}
        {(stats?.averageRating ?? 5) < 4.0 && (
          <RecoveryActions
            actions={recoveryActions}
            onActionClick={(action) => {
              if (action.id === "reply-negative") {
                setFilter("pending");
              } else if (action.id === "fix-issue" && action.topic) {
                setSelectedIssue({
                  topic: action.topic,
                  count: action.count || 1,
                  impact: action.impact,
                });
                setViewPlanDialogOpen(true);
              } else if (action.id === "get-reviews") {
                setReviewLinkDialogOpen(true);
              } else if (action.id === "maintain-replies") {
                // Open AI chat with a tip about response time
                openAgent();
                toast.info(t("ask_tips_response_time"));
              } else if (action.id === "enable-auto-reply") {
                // Open auto-reply settings
                setSettingsOpen(true);
              }
            }}
          />
        )}

        {/* ═══════════════════════════════════════════════════════
            MAIN CONTENT: Reviews List + Insights Sidebar
        ═══════════════════════════════════════════════════════ */}
        <div className="flex gap-5">
          {/* Reviews List Section */}
          <div className="flex-1 min-w-0">
            <div className="bg-zinc-900/30 border border-white/10 rounded-xl overflow-hidden">
              {/* Header with filters */}
              <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-white font-semibold">
                    {t("all_reviews")}
                  </h3>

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
                    onClick={() => setSelectionMode(!selectionMode)}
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
                </div>
              </div>

              {/* Selected Reviews Bar (when in selection mode) */}
              {selectionMode && selectedReviews.length > 0 && (
                <div className="px-5 py-3 border-b border-white/5 bg-primary/5">
                  <SelectedReviewsBar
                    selectedReviews={selectedReviews}
                    onRemove={deselectReview}
                    onClearAll={clearSelectedReviews}
                  />
                  <div className="flex gap-2 mt-2">
                    <Button
                      size="sm"
                      onClick={handleAskAIAboutSelected}
                      className="text-xs bg-primary hover:bg-primary/80"
                    >
                      <MessageSquare className="w-3.5 h-3.5 mr-1" />
                      {t("ask_ai_about")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs border-white/10"
                      onClick={handleBatchGenerateReplies}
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
                  </div>
                </div>
              )}

              {/* Reviews List */}
              <div className="divide-y divide-white/5">
                {/* Error State */}
                {error && (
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
                        review.starRating <= 2 && !review.reply;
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
                              reply: review.reply?.comment ?? null,
                              isReplied: !!review.reply,
                              reviewDate: new Date(review.createTime),
                            }}
                            compact={true}
                            selectable={selectionMode}
                            isSelected={selectedReviews.some(
                              (r) => r.id === review.id,
                            )}
                            onSelectionChange={(selected) =>
                              handleReviewSelection(review, selected)
                            }
                            onGenerateAIReply={() => handleGenerateAI(review)}
                            onWriteReply={() => handleGenerateAI(review)}
                            onEditReply={() => handleEditReply(review)}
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
                      icon={MessageSquare}
                      title={t("no_reviews_found")}
                      description={
                        debouncedSearch || filter !== "all"
                          ? t("adjust_filters")
                          : t("reviews_appear_here")
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Insights Sidebar */}
          <ReviewInsightsSidebar
            ratingDistribution={ratingDistribution}
            hurtingTopics={hurtingTopics}
            helpingTopics={helpingTopics}
            isLoadingTopics={isLoadingTopics}
          />
        </div>

        {/* ═══════════════════════════════════════════════════════
            AUTO-REPLY SETTINGS DRAWER
        ═══════════════════════════════════════════════════════ */}
        <AutoReplySettings
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          initialSettings={autoReplySettings}
          onSave={handleSaveSettings}
          locationId={locationId}
        />

        {/* ═══════════════════════════════════════════════════════
            AI Reply Dialog
        ═══════════════════════════════════════════════════════ */}
        {selectedReview && (
          <AIReplyDialog
            open={aiReplyDialogOpen}
            onOpenChange={setAiReplyDialogOpen}
            review={selectedReview}
            locationName="Your Business"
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
          locationName={locationData?.name || "Your Business"}
          placeId={locationData?.placeId}
          mapsUri={locationData?.mapsUri}
          logoUrl={locationData?.logoUrl}
        />

        {/* ═══════════════════════════════════════════════════════
            VIEW IMPROVEMENT PLAN DIALOG
        ═══════════════════════════════════════════════════════ */}
        {selectedIssue && (
          <ViewPlanDialog
            open={viewPlanDialogOpen}
            onOpenChange={setViewPlanDialogOpen}
            locationId={locationId}
            issue={selectedIssue}
            onFilterNegative={() => setFilter("negative")}
          />
        )}
      </div>
    </ContextProvider>
  );
}
