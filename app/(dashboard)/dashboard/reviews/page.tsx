import { Suspense } from "react";
import { ReviewsClient } from "./reviews-client";
import {
  getReviewsAction,
  getReviewStatsAction,
  getLocationsForSyncAction,
} from "@/app/actions/reviews";
import { getLocationSettingsAction } from "@/app/actions/location-settings";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin } from "lucide-react";

interface ReviewsPageProps {
  searchParams: {
    page?: string;
    limit?: string;
    locationId?: string;
    status?: "all" | "pending" | "replied" | "negative";
    search?: string;
  };
}

// Loading skeleton
function ReviewsLoading() {
  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="flex gap-3">
          <Skeleton className="h-10 w-[200px]" />
          <Skeleton className="h-10 w-24" />
        </div>
      </div>

      {/* Stats Skeleton */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>

      {/* Filters Skeleton */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Skeleton className="h-10 flex-1" />
        <Skeleton className="h-10 w-32" />
      </div>

      {/* Review Cards Skeleton */}
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
    </div>
  );
}

// Empty state component
function EmptyState({
  hasGoogleAccount,
  hasLocations,
}: {
  hasGoogleAccount?: boolean;
  hasLocations?: boolean;
}) {
  if (!hasGoogleAccount) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="rounded-full bg-muted p-6 mb-4">
          <MapPin className="h-12 w-12 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-2">
          Connect Your Google Business Account
        </h3>
        <p className="text-muted-foreground max-w-sm">
          To view and manage reviews, please connect your Google Business Profile in Settings.
        </p>
      </div>
    );
  }

  if (!hasLocations) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="rounded-full bg-muted p-6 mb-4">
          <MapPin className="h-12 w-12 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No Locations Found</h3>
        <p className="text-muted-foreground max-w-sm">
          Please sync your locations first to view reviews.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="rounded-full bg-muted p-6 mb-4">
        <MapPin className="h-12 w-12 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2">No Reviews Yet</h3>
      <p className="text-muted-foreground max-w-sm">
        Reviews will appear here once they are synced from Google.
      </p>
    </div>
  );
}

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  // Parse search params
  const page = searchParams.page ? parseInt(searchParams.page) : 1;
  const limit = searchParams.limit ? parseInt(searchParams.limit) : 6;
  const locationId = searchParams.locationId;
  const status = searchParams.status || "all";
  const searchQuery = searchParams.search;

  // Fetch data in parallel
  const [reviewsResult, statsResult, locationsResult] = await Promise.all([
    getReviewsAction({
      page,
      limit,
      locationId,
      status,
      searchQuery,
    }),
    getReviewStatsAction({ locationId }),
    getLocationsForSyncAction({}),
  ]);

  // Fetch location settings if a specific location is selected
  let initialSettings = null;
  if (locationId) {
    const settingsResult = await getLocationSettingsAction(locationId);
    if (settingsResult.success && settingsResult.settings) {
      initialSettings = settingsResult.settings;
    }
  }

  // Handle error cases
  if (!reviewsResult.success) {
    return (
      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reviews</h1>
          <p className="text-muted-foreground mt-1">
            Manage and respond to customer reviews
          </p>
        </div>
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <p className="text-sm text-destructive">{reviewsResult.error || "Failed to load reviews"}</p>
        </div>
      </div>
    );
  }

  const reviewsData = reviewsResult.data;
  if (!reviewsData) {
    return (
      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reviews</h1>
          <p className="text-muted-foreground mt-1">
            Manage and respond to customer reviews
          </p>
        </div>
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <p className="text-sm text-destructive">No data returned</p>
        </div>
      </div>
    );
  }

  // Show empty state if no Google account or locations
  if (!reviewsData.hasGoogleAccount || !reviewsData.hasLocations) {
    return (
      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reviews</h1>
          <p className="text-muted-foreground mt-1">
            Manage and respond to customer reviews
          </p>
        </div>
        <EmptyState
          hasGoogleAccount={reviewsData.hasGoogleAccount}
          hasLocations={reviewsData.hasLocations}
        />
      </div>
    );
  }

  // Prepare data for client component
  const locations = locationsResult.success && locationsResult.data
    ? locationsResult.data.locations.map((loc) => ({
        id: loc.id,
        name: loc.locationName,
      }))
    : [];

  const stats = statsResult.success && statsResult.data?.stats
    ? statsResult.data.stats
    : {
        totalReviews: 0,
        averageRating: 0,
        repliedCount: 0,
        repliedPercentage: 0,
        pendingCount: 0,
        negativeCount: 0,
      };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <ReviewsClient
        initialReviews={reviewsData.reviews}
        initialPagination={reviewsData.pagination}
        initialStats={stats}
        locations={locations}
        selectedLocationId={locationId}
        initialSettings={initialSettings}
      />
    </div>
  );
}

// Optional: Add loading boundary
export function Loading() {
  return <ReviewsLoading />;
}
