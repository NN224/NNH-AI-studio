import { getLocationInsights } from "@/app/data/insights";
import { InsightsClient } from "./insights-client";
import { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { locations, googleAccounts, profiles } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getCachedAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Suspense } from "react";
import InsightsLoading from "./loading";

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
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      title: "Insights & Rankings | NNH AI Studio",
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
    .where(and(eq(locations.id, locationId), eq(profiles.id, user.id)))
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (location === null) {
    return {
      title: "Insights Not Found | NNH AI Studio",
      description: "Location insights not available",
    };
  }

  const addressData = location.address as { locality?: string } | null;
  const city = addressData?.locality;
  const hasCity = city !== null && city !== undefined && city !== "";

  return {
    title: `${location.locationName} - Insights & Rankings | NNH AI Studio`,
    description: `Track rankings and performance analytics for ${location.locationName}${hasCity ? ` in ${city}` : ""}`,
  };
}

// ============================================================================
// Async Data Fetcher (wrapped in Suspense for streaming)
// ============================================================================

async function InsightsDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  const insightsData = await getLocationInsights({
    locationId,
    days: INSIGHTS_DEFAULT_DAYS,
  });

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

  return <InsightsClient initialData={insightsData} locationId={locationId} />;
}

// ============================================================================
// Page Component
// ============================================================================

export default async function InsightsPage({
  params,
}: InsightsPageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  return (
    <Suspense fallback={<InsightsLoading />}>
      <InsightsDataFetcher locationId={locationId} />
    </Suspense>
  );
}
