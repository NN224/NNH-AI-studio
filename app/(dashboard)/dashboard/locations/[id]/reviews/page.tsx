"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import {
  MessageSquare,
  Star,
  Clock,
  CheckCircle2,
  Search,
  Loader2,
  Zap,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  StatCard,
  EmptyState,
  PageSkeleton,
} from "@/components/locations/shared";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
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
  toggleAutoReplyAction,
} from "@/app/actions/location-settings";
import type { LocationSettings } from "@/lib/db/schema";
import { ContextProvider } from "@/components/agent/context-provider";
import type { ReviewsContextData } from "@/lib/store/agent-store";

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

interface ReviewsResponse {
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
  settings?: LocationSettings | null
): AutoReplySettingsFormValues => {
  const source = settings?.autoReply;

  return {
    enabled: source?.enabled ?? defaultAutoReplySettings.enabled,
    rules: {
      fiveStar: {
        action: source?.rules.fiveStar.action ?? defaultAutoReplySettings.rules.fiveStar.action,
        tone: source?.rules.fiveStar.tone ?? defaultAutoReplySettings.rules.fiveStar.tone,
        delay: source?.rules.fiveStar.delay ?? defaultAutoReplySettings.rules.fiveStar.delay,
      },
      fourStar: {
        action: source?.rules.fourStar.action ?? defaultAutoReplySettings.rules.fourStar.action,
        tone: source?.rules.fourStar.tone ?? defaultAutoReplySettings.rules.fourStar.tone,
        delay: source?.rules.fourStar.delay ?? defaultAutoReplySettings.rules.fourStar.delay,
      },
      threeStar: {
        action: source?.rules.threeStar.action ?? defaultAutoReplySettings.rules.threeStar.action,
        notify: source?.rules.threeStar.notify ?? defaultAutoReplySettings.rules.threeStar.notify,
      },
      negative: {
        action: source?.rules.negative.action ?? defaultAutoReplySettings.rules.negative.action,
        notifyEmail: source?.rules.negative.notifyEmail ?? defaultAutoReplySettings.rules.negative.notifyEmail,
      },
    },
  };
};

// ============================================================================
// Custom Hook for Infinite Reviews
// ============================================================================

function useInfiniteReviews(
  locationId: string,
  filter: "all" | "pending" | "replied",
  searchQuery: string
) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  // Track filter/search changes to reset
  const prevFilterRef = useRef(filter);
  const prevSearchRef = useRef(searchQuery);

  const fetchReviews = useCallback(async (pageNum: number, reset = false) => {
    if (!reset && isFetching) return;

    setIsFetching(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        pageSize: "20",
      });

      if (filter !== "all") {
        params.set("filter", filter);
      }

      if (searchQuery.trim()) {
        params.set("search", searchQuery.trim());
      }

      const response = await fetch(
        `/api/locations/${locationId}/reviews?${params}`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch reviews");
      }

      const data: ReviewsResponse = await response.json();

      // Update stats only on first page or reset
      if (pageNum === 1 || reset) {
        setStats({
          totalCount: data.totalCount,
          averageRating: data.averageRating,
          pendingCount: data.pendingCount,
          repliedCount: data.repliedCount,
        });
      }

      // Append or reset reviews
      setReviews((prev) =>
        reset ? data.reviews : [...prev, ...data.reviews]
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
  }, [locationId, filter, searchQuery, isFetching, page]);

  // Initial load
  useEffect(() => {
    setIsLoading(true);
    setReviews([]);
    setPage(1);
    setHasMore(true);
    fetchReviews(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationId]); // Only depend on locationId for initial load

  // Handle filter/search changes
  useEffect(() => {
    if (prevFilterRef.current !== filter || prevSearchRef.current !== searchQuery) {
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
  const params = useParams();
  const locationId = params.id as string;

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "replied">("all");
  const [aiReplyDialogOpen, setAiReplyDialogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [selectedReview, setSelectedReview] = useState<{
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  } | null>(null);
  const [existingReply, setExistingReply] = useState<string | null>(null);

  // Auto-reply settings
  const [autoReplySettings, setAutoReplySettings] = useState<AutoReplySettingsFormValues>(
    defaultAutoReplySettings
  );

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

  const {
    reviews,
    stats,
    isLoading,
    isFetching,
    hasMore,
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
    toast.success("Reply posted successfully!");
    refresh();
  };

  const handleAutoReplyToggle = async () => {
    if (autoReplySettings.enabled) {
      // Turning off
      const result = await toggleAutoReplyAction(locationId, false);
      if (result.success) {
        setAutoReplySettings((prev) => ({ ...prev, enabled: false }));
        toast.info("Auto-reply disabled");
      } else {
        toast.error(result.error || "Failed to disable auto-reply");
      }
    } else {
      // Turning on - open settings drawer
      setSettingsOpen(true);
    }
  };

  const handleSaveSettings = async (settings: AutoReplySettingsFormValues) => {
    const fullSettings: LocationSettings = {
      autoReply: settings,
    };

    const result = await saveLocationSettingsAction(locationId, fullSettings);

    if (result.success) {
      setAutoReplySettings(settings);
      toast.success(
        settings.enabled
          ? "Auto-reply enabled successfully!"
          : "Settings saved successfully!"
      );
    } else {
      toast.error(result.error || "Failed to save settings");
    }
  };

  if (isLoading && reviews.length === 0) return <PageSkeleton />;

  // Prepare context data for AI sidebar
  const contextData: ReviewsContextData = {
    reviews: reviews.map((review) => ({
      id: review.id,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
      isReplied: !!review.reply,
      reviewDate: new Date(review.createTime),
    })),
    filters:
      filter !== "all"
        ? { isReplied: filter === "replied" ? true : false }
        : undefined,
  };

  return (
    <ContextProvider
      context={{
        pageType: "reviews",
        data: contextData,
        suggestedActions: [
          "Generate reply for negative reviews",
          "Analyze sentiment trends",
          "Identify recurring complaints",
        ],
      }}
    >
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
      {/* ═══════════════════════════════════════════════════════
          STATS ROW
      ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={MessageSquare}
          label="Total Reviews"
          value={stats?.totalCount ?? 0}
          color="default"
        />
        <StatCard
          icon={Star}
          label="Average Rating"
          value={
            stats?.averageRating
              ? stats.averageRating.toFixed(1)
              : "—"
          }
          color="primary"
        />
        <StatCard
          icon={Clock}
          label="Pending"
          value={stats?.pendingCount ?? 0}
          color={stats?.pendingCount ? "warning" : "success"}
        />
        <StatCard
          icon={CheckCircle2}
          label="Replied"
          value={stats?.repliedCount ?? 0}
          color="success"
        />
      </div>

      {/* ═══════════════════════════════════════════════════════
          AI AUTO-REPLY CARD
      ═══════════════════════════════════════════════════════ */}
      <div className={cn(
        "flex items-center justify-between p-4 rounded-xl border transition-all",
        autoReplySettings.enabled
          ? "bg-primary/10 border-primary/30"
          : "bg-zinc-900/50 border-white/10"
      )}>
        <div className="flex items-center gap-3">
          <div className={cn(
            "p-2 rounded-lg",
            autoReplySettings.enabled ? "bg-primary/20" : "bg-zinc-800"
          )}>
            <Zap className={cn(
              "h-5 w-5",
              autoReplySettings.enabled ? "text-primary" : "text-zinc-500"
            )} />
          </div>
          <div>
            <h3 className="font-medium text-white flex items-center gap-2">
              AI Auto-Reply
              {autoReplySettings.enabled && (
                <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
                  Active
                </span>
              )}
            </h3>
            <p className="text-sm text-zinc-400">
              {autoReplySettings.enabled
                ? "Automatically responding to new reviews"
                : "Let AI respond to reviews automatically"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {autoReplySettings.enabled && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSettingsOpen(true)}
              className="text-zinc-400 hover:text-white"
            >
              <Settings2 className="h-4 w-4 mr-1" />
              Configure
            </Button>
          )}
          <Switch
            checked={autoReplySettings.enabled}
            onCheckedChange={handleAutoReplyToggle}
            disabled={isLoadingSettings}
          />
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          FILTERS & SEARCH
      ═══════════════════════════════════════════════════════ */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            type="search"
            placeholder="Search reviews..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-zinc-900/50 border-white/10 text-white placeholder:text-zinc-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("all")}
            className={cn(
              filter === "all"
                ? "bg-primary text-black"
                : "border-white/10 text-zinc-400 hover:text-white"
            )}
          >
            All
          </Button>
          <Button
            variant={filter === "pending" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("pending")}
            className={cn(
              filter === "pending"
                ? "bg-amber-500 text-black"
                : "border-white/10 text-zinc-400 hover:text-white"
            )}
          >
            Pending
          </Button>
          <Button
            variant={filter === "replied" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("replied")}
            className={cn(
              filter === "replied"
                ? "bg-emerald-500 text-black"
                : "border-white/10 text-zinc-400 hover:text-white"
            )}
          >
            Replied
          </Button>
        </div>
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
          REVIEWS LIST WITH INFINITE SCROLL
      ═══════════════════════════════════════════════════════ */}
      <section>
        {reviews.length > 0 ? (
          <InfiniteList
            hasMore={hasMore}
            isFetching={isFetching}
            fetchNextPage={fetchNextPage}
            loadingIndicator={
              <div className="flex items-center justify-center gap-2 py-4 text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Loading more reviews...</span>
              </div>
            }
            endMessage={
              reviews.length > 20 ? (
                <span>You&apos;ve seen all {stats?.totalCount} reviews</span>
              ) : undefined
            }
          >
            {reviews.map((review) => (
              <ReviewCardNew
                key={review.id}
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
                onGenerateAIReply={() => handleGenerateAI(review)}
                onWriteReply={() => handleGenerateAI(review)}
                onEditReply={() => handleEditReply(review)}
              />
            ))}
          </InfiniteList>
        ) : isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <EmptyState
            icon={MessageSquare}
            title="No Reviews Found"
            description={
              debouncedSearch || filter !== "all"
                ? "Try adjusting your search or filter criteria."
                : "When customers leave reviews, they'll appear here. You can respond to them and generate AI replies."
            }
          />
        )}
      </section>
      </div>
    </ContextProvider>
  );
}
