import { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getLocation } from "@/app/data/locations";
import {
  getLocationReviews,
  type ReviewsFilter,
  type ReviewsSortBy,
} from "@/app/data/reviews";
import { notFound } from "next/navigation";
import ReviewsLoading from "./reviews-loading";

export const metadata: Metadata = {
  title: "Reviews | NNH AI Studio",
  description: "Manage and respond to Google Business Profile reviews",
};

interface ReviewsPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    showPending?: string;
  }>;
}

/**
 * Server Component that pre-fetches critical data in parallel,
 * then streams the client component with initial props.
 *
 * This eliminates 2 client-side round-trips:
 * - getLocationAction (location name, placeId, mapsUri)
 * - getSubscriptionStatus (canUseAI flag)
 */
async function ReviewsDataFetcher({
  locationId,
  initialFilter,
  initialSortBy,
}: {
  locationId: string;
  initialFilter: ReviewsFilter;
  initialSortBy: ReviewsSortBy;
}): Promise<React.JSX.Element> {
  // Dynamically import client component (keeps bundle clean)
  const { ReviewsClient } = await import("./reviews-client");

  // Fetch location + subscription IN PARALLEL on server
  const [location, initialReviewsData, subscriptionData] = await Promise.all([
    getLocation(locationId),
    getLocationReviews({
      locationId,
      page: 1,
      pageSize: 20,
      filter: initialFilter,
      sortBy: initialSortBy,
    }),
    (async (): Promise<{ canUseAI: boolean }> => {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return { canUseAI: false };
      const { data } = await supabase
        .from("profiles")
        .select("subscription_tier")
        .eq("id", user.id)
        .single();
      const tier = data?.subscription_tier ?? "free";
      return { canUseAI: tier !== "free" };
    })(),
  ]);

  if (!location) {
    notFound();
  }

  const metadata = location.metadata as {
    placeId?: string | null;
    mapsUri?: string | null;
    logoUrl?: string | null;
  } | null;

  return (
    <ReviewsClient
      locationId={locationId}
      initialLocationData={{
        name: location.locationName,
        placeId: metadata?.placeId ?? null,
        mapsUri: metadata?.mapsUri ?? null,
        logoUrl: metadata?.logoUrl ?? null,
      }}
      initialCanUseAI={subscriptionData.canUseAI}
      initialReviewsData={initialReviewsData}
      initialFilter={initialFilter}
      initialSortBy={initialSortBy}
    />
  );
}

export default async function ReviewsPage({
  params,
  searchParams,
}: ReviewsPageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;
  const resolvedSearchParams = await searchParams;

  const showPending = resolvedSearchParams.showPending === "true";
  const initialFilter: ReviewsFilter = showPending ? "pending" : "all";
  const initialSortBy: ReviewsSortBy = showPending
    ? "pending_first"
    : "date_desc";

  return (
    <Suspense fallback={<ReviewsLoading />}>
      <ReviewsDataFetcher
        locationId={locationId}
        initialFilter={initialFilter}
        initialSortBy={initialSortBy}
      />
    </Suspense>
  );
}
