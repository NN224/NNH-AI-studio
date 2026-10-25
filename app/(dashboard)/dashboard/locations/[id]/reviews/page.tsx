import type React from "react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getEntitlements } from "@/app/data/subscription";
import { getLocation, type LocationDetail } from "@/app/data/locations";
import {
  getLocationReviews,
  type LocationReviewsResult,
  type ReviewsFilter,
  type ReviewsSortBy,
} from "@/app/data/reviews";
import {
  getLocationReviewStats,
  type LocationReviewStats,
} from "@/app/data/review-stats";
import {
  normalizeAutoReplyFlags,
  type AutoReplyFlags,
} from "@/lib/reviews/auto-reply-settings";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { ReviewsSideColumn } from "./_components/reviews-side-column";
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

interface LoadedReviewsTabData {
  location: LocationDetail | null;
  initialReviewsData: LocationReviewsResult | null;
  reviewStats: LocationReviewStats | null;
  entitlements: Awaited<ReturnType<typeof getEntitlements>>;
  isGoogleExpired: boolean;
}

async function loadReviewsTabData(
  locationId: string,
  initialFilter: ReviewsFilter,
  initialSortBy: ReviewsSortBy,
): Promise<LoadedReviewsTabData> {
  const [location, initialReviewsData, reviewStats, entitlements, accountRows] =
    await Promise.all([
      getLocation(locationId),
      getLocationReviews({
        locationId,
        page: 1,
        pageSize: 20,
        filter: initialFilter,
        sortBy: initialSortBy,
      }),
      getLocationReviewStats(locationId),
      getEntitlements(),
      db
        .select({ status: googleAccounts.status })
        .from(googleAccounts)
        .innerJoin(locations, eq(locations.accountId, googleAccounts.id))
        .where(eq(locations.id, locationId))
        .limit(1),
    ]);

  return {
    location,
    initialReviewsData,
    reviewStats,
    entitlements,
    isGoogleExpired: (accountRows[0]?.status ?? "disconnected") !== "connected",
  };
}

function buildLocationProps(location: LocationDetail): {
  initialLocationData: {
    name: string;
    placeId: string | null;
    mapsUri: string | null;
    logoUrl: string | null;
    googleReviewCount: number | null;
  };
  initialAutoReplyPreferences: {
    autonomousEnabled: boolean;
    autoReplyPositive: boolean;
    autoReplyNegative: boolean;
  };
} {
  const locationMeta = location.metadata as {
    placeId?: string | null;
    mapsUri?: string | null;
    logoUrl?: string | null;
  } | null;
  const normalizedAutoReply = normalizeAutoReplyFlags({
    enabled: location.autonomousEnabled ?? false,
    settings:
      (location.autonomousSettings as Partial<AutoReplyFlags> | null) ?? null,
  });

  return {
    initialLocationData: {
      name: location.locationName,
      placeId: locationMeta?.placeId ?? null,
      mapsUri: locationMeta?.mapsUri ?? null,
      logoUrl: locationMeta?.logoUrl ?? null,
      googleReviewCount: location.totalReviewCount ?? null,
    },
    initialAutoReplyPreferences: {
      autonomousEnabled: location.autonomousEnabled ?? false,
      autoReplyPositive: normalizedAutoReply.autoReplyPositive,
      autoReplyNegative: normalizedAutoReply.autoReplyNegative,
    },
  };
}

interface ReviewsDataFetcherProps {
  locationId: string;
  initialFilter: ReviewsFilter;
  initialSortBy: ReviewsSortBy;
}

/**
 * Server Component that pre-fetches critical data in parallel,
 * then streams the client inbox alongside the sticky review insights column.
 */
async function ReviewsDataFetcher({
  locationId,
  initialFilter,
  initialSortBy,
}: ReviewsDataFetcherProps): Promise<React.JSX.Element> {
  const [{ ReviewsClient }, data] = await Promise.all([
    import("./reviews-client"),
    loadReviewsTabData(locationId, initialFilter, initialSortBy),
  ]);

  if (data.location === null || data.reviewStats === null) {
    notFound();
  }

  const { initialLocationData, initialAutoReplyPreferences } =
    buildLocationProps(data.location);
  const { initialReviewsData, reviewStats, entitlements } = data;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <ReviewsClient
            locationId={locationId}
            initialLocationData={initialLocationData}
            initialAutoReplyPreferences={initialAutoReplyPreferences}
            canDraftReplies={entitlements.features.ai}
            repliesUsed={entitlements.usage.aiRepliesPerMonth}
            repliesLimit={entitlements.quotas.aiRepliesPerMonth}
            repliesRemaining={entitlements.remaining.aiRepliesPerMonth}
            initialReviewsData={initialReviewsData}
            initialFilter={initialFilter}
            initialSortBy={initialSortBy}
            isGoogleExpired={data.isGoogleExpired}
          />
        </div>
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <ReviewsSideColumn
            stats={reviewStats}
            totalCount={initialReviewsData?.totalCount ?? 0}
            repliedCount={initialReviewsData?.repliedCount ?? 0}
          />
        </aside>
      </div>
    </div>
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
