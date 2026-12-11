import { getLocationInsights } from "@/app/data/insights";
import { getOverviewFacts } from "@/app/data/overview-reasons";
import { getLocationAudit } from "@/app/data/audit";
import { getKeywordProfileTexts } from "@/app/data/keyword-profile-texts";
import { InsightsClient } from "./insights-client";
import { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { locations, googleAccounts, profiles } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getCachedAuth } from "@/lib/auth";
import { Suspense } from "react";
import InsightsLoading from "./loading";
import type { InsightsPeriod } from "@/lib/types/insights";
import type { LocationAddress } from "@/lib/types/location";
import { addressPlaces } from "@/lib/insights/keyword-relevance";

// ============================================================================
// Constants
// ============================================================================

/** Default number of days to fetch insights data for */
const INSIGHTS_DEFAULT_DAYS = 30 as const;

// ============================================================================
// Types
// ============================================================================

interface InsightsPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams?: Promise<{
    period?: string;
  }>;
}

// ============================================================================
// Dynamic Metadata (SEO)
// ============================================================================

export async function generateMetadata({
  params,
}: InsightsPageProps): Promise<Metadata> {
  const { id: locationId } = await params;

  // SECURITY: Check authentication first before querying database
  // to prevent leaking location info to unauthorized users
  const { userId, isAuthenticated } = await getCachedAuth();

  if (!isAuthenticated || userId === null) {
    return {
      title: "Performance | NNH AI Studio",
      description: "Track business performance and rankings on Google",
    };
  }

  // Authenticated - enforce RLS chain: profiles → google_accounts → locations
  const location = await db
    .select({
      locationName: locations.locationName,
      address: locations.address,
    })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
    .where(and(eq(locations.id, locationId), eq(profiles.id, userId)))
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (location === null) {
    return {
      title: "Performance Not Found | NNH AI Studio",
      description: "Location performance data not available",
    };
  }

  const addressData = location.address as { locality?: string } | null;
  const city = addressData?.locality;
  const hasCity = city !== null && city !== undefined && city !== "";

  return {
    title: `${location.locationName} - Performance | NNH AI Studio`,
    description: `Track performance analytics for ${location.locationName}${hasCity ? ` in ${city}` : ""}`,
  };
}

// ============================================================================
// Async Data Fetcher (wrapped in Suspense for streaming)
// ============================================================================

async function InsightsDataFetcher({
  locationId,
  period = "30d",
}: {
  locationId: string;
  period?: InsightsPeriod;
}): Promise<React.JSX.Element> {
  const days =
    period === "7d" ? 7 : period === "90d" ? 90 : INSIGHTS_DEFAULT_DAYS;

  // Load insights data, Google account connection status, and location details concurrently
  const [
    insightsData,
    accountRows,
    locationDetails,
    facts,
    audit,
    profileTexts,
  ] = await Promise.all([
    getLocationInsights({
      locationId,
      days,
    }),
    db
      .select({ status: googleAccounts.status })
      .from(googleAccounts)
      .innerJoin(locations, eq(locations.accountId, googleAccounts.id))
      .where(eq(locations.id, locationId))
      .limit(1),
    db
      .select({
        locationName: locations.locationName,
        primaryCategory: locations.primaryCategory,
        additionalCategories: locations.additionalCategories,
        address: locations.address,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1)
      .then((rows) => rows[0] ?? null),
    // Real facts and audit signals that explain a drop in views (same as Overview).
    getOverviewFacts(locationId),
    getLocationAudit(locationId),
    getKeywordProfileTexts(locationId),
  ]);

  const signals = audit
    ? [
        ...audit.activitySignals,
        ...audit.reviewSignals,
        ...audit.visibilitySignals,
      ]
    : [];
  const googleStatus = accountRows[0]?.status ?? "disconnected";
  const isGoogleExpired = googleStatus !== "connected";

  // Handle different error cases when DAL returns null
  if (insightsData === null || insightsData === undefined) {
    // 1. Check if user is authenticated (cached per request)
    const { userId, isAuthenticated } = await getCachedAuth();

    if ((isAuthenticated ?? false) !== true || (userId ?? "").trim() === "") {
      redirect(`/login?redirect=/dashboard/locations/${locationId}/insights`);
    }

    // 2. Check if location exists AND user has ownership through RLS chain
    const ownedLocation = await db
      .select({ id: locations.id })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
      .where(
        and(eq(locations.id, locationId), eq(profiles.id, userId as string)),
      )
      .limit(1)
      .then((rows) => rows[0] ?? null);

    if (ownedLocation === null) {
      notFound();
    }
  }

  if (insightsData === null || insightsData === undefined) {
    notFound();
  }

  const categories: string[] = [];
  if (locationDetails?.primaryCategory) {
    categories.push(locationDetails.primaryCategory);
  }
  if (Array.isArray(locationDetails?.additionalCategories)) {
    for (const cat of locationDetails.additionalCategories) {
      if (typeof cat === "string" && cat.trim() !== "") {
        categories.push(cat.trim());
      } else if (cat && typeof cat === "object") {
        const dName =
          (cat as { displayName?: string; name?: string }).displayName ??
          (cat as { displayName?: string; name?: string }).name;
        if (typeof dName === "string" && dName.trim() !== "") {
          categories.push(dName.trim());
        }
        // Display names follow the profile language (often Arabic); the stable
        // id ("gcid:dance_club") gives the English words keywords are matched on.
        const categoryId = (cat as { categoryId?: string }).categoryId;
        if (typeof categoryId === "string" && categoryId.startsWith("gcid:")) {
          categories.push(categoryId.slice(5).replace(/_/g, " "));
        }
      }
    }
  }

  const locationName =
    locationDetails?.locationName ?? insightsData.location?.name ?? "Location";

  return (
    <InsightsClient
      initialData={insightsData}
      locationId={locationId}
      locationName={locationName}
      categories={categories}
      places={addressPlaces(
        (locationDetails?.address ?? null) as LocationAddress | null,
      )}
      initialPeriod={period}
      isGoogleExpired={isGoogleExpired}
      facts={facts}
      signals={signals}
      profileTexts={profileTexts}
    />
  );
}

// ============================================================================
// Page Component
// ============================================================================

export default async function InsightsPage({
  params,
  searchParams,
}: InsightsPageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;
  const resolvedSearchParams = await searchParams;
  const periodParam = resolvedSearchParams?.period;
  const validPeriod: InsightsPeriod =
    periodParam === "7d" || periodParam === "90d" ? periodParam : "30d";

  return (
    <Suspense fallback={<InsightsLoading />}>
      <InsightsDataFetcher locationId={locationId} period={validPeriod} />
    </Suspense>
  );
}
