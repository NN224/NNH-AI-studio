"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { MapPin, Loader2, MessageSquare, Globe } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ReviewStats } from "@/components/reviews/review-stats";
import { ReviewFilters } from "@/components/reviews/review-filters";
import { ReviewCardNew } from "@/components/reviews/review-card-new";
import { AIReplyDialog } from "@/components/reviews/ai-reply-dialog";
import { InfiniteList } from "@/components/ui/infinite-list";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

interface Review {
  id: string;
  googleReviewId: string;
  reviewerName: string;
  reviewerPhotoUrl: string | null;
  starRating: number;
  comment: string | null;
  createTime: string;
  updateTime: string;
  reply: {
    comment: string;
    updateTime: string;
  } | null;
  isReplied: boolean;
  locationId: string;
  locationName: string;
}

interface ReviewsResponse {
  reviews: Review[];
  totalCount: number;
  filteredCount: number;
  averageRating: number;
  pendingCount: number;
  repliedCount: number;
  negativeCount: number;
  locations: Array<{ id: string; name: string }>;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

interface Stats {
  totalCount: number;
  averageRating: number;
  pendingCount: number;
  repliedCount: number;
  negativeCount: number;
}

interface ReviewsClientProps {
  initialLocationId?: string;
}

// ============================================================================
// Custom Hook for Infinite Reviews
// ============================================================================

function useInfiniteGlobalReviews(
  locationId: string,
  status: "all" | "pending" | "replied" | "negative",
  searchQuery: string
) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [locations, setLocations] = useState<Array<{ id: string; name: string }>>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  // Track filter changes to reset
  const prevLocationRef = useRef(locationId);
  const prevStatusRef = useRef(status);
  const prevSearchRef = useRef(searchQuery);

  const fetchReviews = useCallback(
    async (pageNum: number, reset = false) => {
      if (!reset && isFetching) return;

      setIsFetching(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          page: pageNum.toString(),
          pageSize: "20",
        });

        if (locationId !== "all") {
          params.set("locationId", locationId);
        }

        if (status !== "all") {
          params.set("status", status);
        }

        if (searchQuery.trim()) {
          params.set("search", searchQuery.trim());
        }

        const response = await fetch(`/api/reviews?${params}`);

        if (!response.ok) {
          throw new Error("Failed to fetch reviews");
        }

        const data: ReviewsResponse = await response.json();

        // Update stats and locations on first page or reset
        if (pageNum === 1 || reset) {
          setStats({
            totalCount: data.totalCount,
            averageRating: data.averageRating,
            pendingCount: data.pendingCount,
            repliedCount: data.repliedCount,
            negativeCount: data.negativeCount,
          });
          setLocations(data.locations);
        }

        // Append or reset reviews
        setReviews((prev) =>
          reset ? data.reviews : [...prev, ...data.reviews]
        );
        setHasMore(data.hasMore);
        setPage(pageNum);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
        if (pageNum === 1) {
          setStats({
            totalCount: 0,
            averageRating: 0,
            pendingCount: 0,
            repliedCount: 0,
            negativeCount: 0,
          });
        }
      } finally {
        setIsLoading(false);
        setIsFetching(false);
      }
    },
    [locationId, status, searchQuery, isFetching]
  );

  // Initial load
  useEffect(() => {
    setIsLoading(true);
    setReviews([]);
    setPage(1);
    setHasMore(true);
    fetchReviews(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle filter changes
  useEffect(() => {
    if (
      prevLocationRef.current !== locationId ||
      prevStatusRef.current !== status ||
      prevSearchRef.current !== searchQuery
    ) {
      prevLocationRef.current = locationId;
      prevStatusRef.current = status;
      prevSearchRef.current = searchQuery;

      setIsLoading(true);
      setReviews([]);
      setPage(1);
      setHasMore(true);
      fetchReviews(1, true);
    }
  }, [locationId, status, searchQuery, fetchReviews]);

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
    locations,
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

export function ReviewsClient({ initialLocationId }: ReviewsClientProps) {
  const [selectedLocation, setSelectedLocation] = useState<string>(initialLocationId || "all");
  const [activeTab, setActiveTab] = useState<"all" | "pending" | "replied" | "negative">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [aiReplyDialogOpen, setAiReplyDialogOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<{
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  } | null>(null);
  const [existingReply, setExistingReply] = useState<string | null>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const {
    reviews,
    locations,
    stats,
    isLoading,
    isFetching,
    hasMore,
    fetchNextPage,
    refresh,
  } = useInfiniteGlobalReviews(selectedLocation, activeTab, debouncedSearch);

  const handleGenerateAIReply = (review: Review) => {
    setSelectedReview({
      id: review.id,
      locationId: review.locationId,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
    });
    setExistingReply(null);
    setAiReplyDialogOpen(true);
  };

  const handleWriteReply = (review: Review) => {
    setSelectedReview({
      id: review.id,
      locationId: review.locationId,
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
      locationId: review.locationId,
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">Reviews</h1>
            <Badge variant="secondary" className="gap-1.5 px-2.5 py-1">
              <Globe className="h-3.5 w-3.5" />
              Overview
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Manage and respond to customer reviews across all locations
          </p>
        </div>

        {/* Location Selector */}
        <Select value={selectedLocation} onValueChange={setSelectedLocation}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <MapPin className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Select location" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Locations</SelectItem>
            {locations.map((location) => (
              <SelectItem key={location.id} value={location.id}>
                {location.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats Bar */}
      <ReviewStats
        totalReviews={stats?.totalCount ?? 0}
        averageRating={stats?.averageRating ?? 0}
        repliedPercentage={
          stats?.totalCount
            ? Math.round((stats.repliedCount / stats.totalCount) * 100)
            : 0
        }
        pendingCount={stats?.pendingCount ?? 0}
      />

      {/* Filters - without auto-reply toggle */}
      <ReviewFilters
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        counts={{
          all: stats?.totalCount ?? 0,
          pending: stats?.pendingCount ?? 0,
          replied: stats?.repliedCount ?? 0,
          negative: stats?.negativeCount ?? 0,
        }}
      />

      {/* AI Reply Dialog */}
      {selectedReview && selectedReview.locationId && (
        <AIReplyDialog
          open={aiReplyDialogOpen}
          onOpenChange={setAiReplyDialogOpen}
          review={selectedReview}
          locationName={
            locations.find((loc) => loc.id === selectedReview.locationId)?.name ||
            reviews.find((r) => r.locationId === selectedReview.locationId)?.locationName ||
            "Your Business"
          }
          locationId={selectedReview.locationId}
          existingReply={existingReply}
          onSuccess={handleReplySuccess}
        />
      )}

      {/* Review List with Infinite Scroll */}
      <div className="space-y-4">
        {isLoading && reviews.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : reviews.length > 0 ? (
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
            <div className="grid gap-4">
              {reviews.map((review) => (
                <ReviewCardNew
                  key={review.id}
                  review={{
                    id: review.id,
                    locationId: review.locationId,
                    reviewerName: review.reviewerName,
                    reviewerPhotoUrl: review.reviewerPhotoUrl,
                    starRating: review.starRating,
                    comment: review.comment,
                    reply: review.reply?.comment ?? null,
                    isReplied: review.isReplied,
                    reviewDate: new Date(review.createTime),
                  }}
                  locationName={review.locationName}
                  onGenerateAIReply={() => handleGenerateAIReply(review)}
                  onWriteReply={() => handleWriteReply(review)}
                  onEditReply={() => handleEditReply(review)}
                />
              ))}
            </div>
          </InfiniteList>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-full bg-muted p-6 mb-4">
              <MessageSquare className="h-12 w-12 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No reviews found</h3>
            <p className="text-muted-foreground max-w-sm">
              {debouncedSearch || activeTab !== "all"
                ? "Try adjusting your search or filters"
                : "No reviews match the selected criteria"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
