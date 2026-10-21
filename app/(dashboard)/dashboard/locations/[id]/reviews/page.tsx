import { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getEntitlements } from "@/app/data/subscription";
import { getLocation } from "@/app/data/locations";
import {
  getLocationReviews,
  type ReviewsFilter,
  type ReviewsSortBy,
} from "@/app/data/reviews";
import {
  normalizeAutoReplyFlags,
  type AutoReplyFlags,
} from "@/lib/reviews/auto-reply-settings";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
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

  // Fetch location + subscription + reviews + Google account connection status IN PARALLEL on server
  const [location, initialReviewsData, entitlements, accountRows] =
    await Promise.all([
      getLocation(locationId),
      getLocationReviews({
        locationId,
        page: 1,
        pageSize: 20,
        filter: initialFilter,
        sortBy: initialSortBy,
      }),
      getEntitlements(),
      db
        .select({ status: googleAccounts.status })
        .from(googleAccounts)
        .innerJoin(locations, eq(locations.accountId, googleAccounts.id))
        .where(eq(locations.id, locationId))
        .limit(1),
    ]);

  if (!location) {
    notFound();
  }

  const googleStatus = accountRows[0]?.status ?? "disconnected";
  const isGoogleExpired = googleStatus !== "connected";

  const metadata = location.metadata as {
    placeId?: string | null;
    mapsUri?: string | null;
    logoUrl?: string | null;
  } | null;

  const normalizedAutoReply = normalizeAutoReplyFlags({
    enabled: location.autonomousEnabled ?? false,
    settings:
      (location.autonomousSettings as Partial<AutoReplyFlags> | null) ?? null,
  });

  return (
    <ReviewsClient
      locationId={locationId}
      initialLocationData={{
        name: location.locationName,
        placeId: metadata?.placeId ?? null,
        mapsUri: metadata?.mapsUri ?? null,
        logoUrl: metadata?.logoUrl ?? null,
        googleReviewCount: location.totalReviewCount ?? null,
      }}
      initialAutoReplyPreferences={{
        autonomousEnabled: location.autonomousEnabled ?? false,
        autoReplyPositive: normalizedAutoReply.autoReplyPositive,
        autoReplyNegative: normalizedAutoReply.autoReplyNegative,
      }}
      canDraftReplies={entitlements.features.ai}
      repliesUsed={entitlements.usage.aiRepliesPerMonth}
      repliesLimit={entitlements.quotas.aiRepliesPerMonth}
      repliesRemaining={entitlements.remaining.aiRepliesPerMonth}
      initialReviewsData={initialReviewsData}
      initialFilter={initialFilter}
      initialSortBy={initialSortBy}
      isGoogleExpired={isGoogleExpired}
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
