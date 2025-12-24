"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  RefreshCw,
  MessageSquare,
  MapPin,
  Star,
  Filter,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ReviewCard } from "@/components/reviews/review-card";
import { fetchAndSyncReviewsAction } from "@/app/actions/reviews";

interface Review {
  id: string;
  googleReviewId: string;
  reviewerName: string;
  reviewerPhotoUrl: string | null;
  starRating: number;
  comment: string | null;
  reply: string | null;
  isReplied: boolean | null;
  reviewDate: Date;
  locationId: string;
  locationName: string;
}

interface Location {
  id: string;
  locationName: string;
}

interface ReviewsClientProps {
  initialReviews: Review[];
  locations: Location[];
  hasGoogleAccount: boolean;
  hasLocations: boolean;
  error?: string;
}

function EmptyState({
  hasGoogleAccount,
  hasLocations,
}: {
  hasGoogleAccount: boolean;
  hasLocations: boolean;
}) {
  if (!hasGoogleAccount) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 p-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <MessageSquare className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="mt-4 text-lg font-semibold">Connect Google Business</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Connect your Google Business Profile to manage your reviews.
        </p>
        <Button asChild className="mt-6 gap-2">
          <a href="/dashboard/settings?tab=integrations">
            <Settings className="h-4 w-4" />
            Go to Settings
          </a>
        </Button>
      </div>
    );
  }

  if (!hasLocations) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 p-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <MapPin className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="mt-4 text-lg font-semibold">No Locations Found</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Sync your locations first before you can view and manage reviews.
        </p>
        <Button asChild className="mt-6">
          <a href="/dashboard/locations">Go to Locations</a>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 p-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <MessageSquare className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="mt-4 text-lg font-semibold">No Reviews Yet</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Select a location and sync to fetch reviews from Google.
      </p>
    </div>
  );
}

export function ReviewsClient({
  initialReviews,
  locations,
  hasGoogleAccount,
  hasLocations,
  error: initialError,
}: ReviewsClientProps) {
  const router = useRouter();

  // Filter state
  const [selectedLocationId, setSelectedLocationId] = useState<string>("all");
  const [selectedRating, setSelectedRating] = useState<string>("all");
  const [isSyncing, setIsSyncing] = useState(false);

  // Show initial error as toast
  if (initialError) {
    toast.error(initialError);
  }

  // Filter reviews
  const filteredReviews = useMemo(() => {
    return initialReviews.filter((review) => {
      const matchesLocation =
        selectedLocationId === "all" || review.locationId === selectedLocationId;
      const matchesRating =
        selectedRating === "all" ||
        review.starRating === parseInt(selectedRating, 10);
      return matchesLocation && matchesRating;
    });
  }, [initialReviews, selectedLocationId, selectedRating]);

  // Get stats
  const stats = useMemo(() => {
    const total = initialReviews.length;
    const replied = initialReviews.filter((r) => r.isReplied).length;
    const avgRating =
      total > 0
        ? (
            initialReviews.reduce((sum, r) => sum + r.starRating, 0) / total
          ).toFixed(1)
        : "0";
    return { total, replied, avgRating };
  }, [initialReviews]);

  const handleSync = async () => {
    if (selectedLocationId === "all") {
      toast.error("Please select a location to sync");
      return;
    }

    setIsSyncing(true);

    try {
      const result = await fetchAndSyncReviewsAction(selectedLocationId);

      if (!result.success) {
        toast.error(result.error ?? "Failed to sync reviews");
      } else {
        toast.success(
          result.syncedCount
            ? `Synced ${result.syncedCount} review${result.syncedCount > 1 ? "s" : ""}`
            : "Sync complete"
        );
        router.refresh();
      }
    } catch {
      toast.error("Failed to sync reviews");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleReplySuccess = () => {
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reviews Management</h1>
          <p className="text-sm text-muted-foreground">
            {stats.total} reviews • {stats.avgRating} avg rating • {stats.replied} replied
          </p>
        </div>
        {hasGoogleAccount && hasLocations && (
          <Button
            onClick={handleSync}
            disabled={isSyncing || selectedLocationId === "all"}
            className="gap-2"
          >
            <RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />
            {isSyncing ? "Syncing..." : "Sync Reviews"}
          </Button>
        )}
      </div>

      {/* Filters */}
      {hasGoogleAccount && hasLocations && locations.length > 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Filter className="h-4 w-4" />
            Filters
          </div>
          
          <div className="flex flex-1 flex-wrap gap-3">
            {/* Location Filter */}
            <Select
              value={selectedLocationId}
              onValueChange={setSelectedLocationId}
            >
              <SelectTrigger className="w-full sm:w-[200px]">
                <MapPin className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {locations.map((location) => (
                  <SelectItem key={location.id} value={location.id}>
                    {location.locationName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Rating Filter */}
            <Select value={selectedRating} onValueChange={setSelectedRating}>
              <SelectTrigger className="w-full sm:w-[150px]">
                <Star className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="All Ratings" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Ratings</SelectItem>
                <SelectItem value="5">5 Stars</SelectItem>
                <SelectItem value="4">4 Stars</SelectItem>
                <SelectItem value="3">3 Stars</SelectItem>
                <SelectItem value="2">2 Stars</SelectItem>
                <SelectItem value="1">1 Star</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Clear Filters */}
          {(selectedLocationId !== "all" || selectedRating !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedLocationId("all");
                setSelectedRating("all");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      )}

      {/* Content */}
      {initialReviews.length === 0 ? (
        <EmptyState
          hasGoogleAccount={hasGoogleAccount}
          hasLocations={hasLocations}
        />
      ) : filteredReviews.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 p-12 text-center">
          <Filter className="h-8 w-8 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold">No Reviews Match Filters</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Try adjusting your filters to see more reviews.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setSelectedLocationId("all");
              setSelectedRating("all");
            }}
            className="mt-4"
          >
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredReviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              onReplySuccess={handleReplySuccess}
            />
          ))}
        </div>
      )}

      {/* Stats Footer */}
      {filteredReviews.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Showing {filteredReviews.length} of {initialReviews.length} reviews
        </p>
      )}
    </div>
  );
}
