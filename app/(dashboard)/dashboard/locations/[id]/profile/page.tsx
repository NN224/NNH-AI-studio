import { notFound } from "next/navigation";
import { Metadata } from "next";
import { Suspense } from "react";
import { getLocation } from "@/app/data/locations";
import { normalizeServiceArea } from "@/lib/profile/service-area";
import { getEntitlements } from "@/app/data/subscription";
import { getLocationAudit } from "@/app/data/audit";
import { rankPriorities } from "@/lib/audit/priorities";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { ProfileClient } from "./profile-client";
import type { ProfileData } from "./hooks/use-profile-data";
import ProfileLoading from "./loading";

// ============================================================================
// Types
// ============================================================================

interface ProfilePageProps {
  params: Promise<{
    id: string;
  }>;
}

// ============================================================================
// Metadata
// ============================================================================

export const metadata: Metadata = {
  title: "Profile | NNH AI Studio",
  description: "Manage your Google Business Profile",
};

// ============================================================================
// Server Data Fetcher (wrapped in Suspense for streaming)
// ============================================================================

async function ProfileDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  // Fetch location, subscription status, audit data, and Google account connection status concurrently
  const [location, entitlements, audit, accountRows] = await Promise.all([
    getLocation(locationId),
    getEntitlements(),
    getLocationAudit(locationId),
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

  const auditSignals = audit
    ? [
        ...audit.activitySignals,
        ...audit.reviewSignals,
        ...audit.visibilitySignals,
      ]
    : [];
  const priorities = rankPriorities(auditSignals, locationId);
  const auditIssueCount = priorities.length;

  // Map LocationDetail → ProfileData
  const profileData: ProfileData = {
    id: location.id,
    locationName: location.locationName,
    primaryCategory: location.primaryCategory,
    primaryCategoryId: location.primaryCategoryId,
    additionalCategories:
      location.additionalCategories as ProfileData["additionalCategories"],
    address: location.address as ProfileData["address"],
    latitude: location.latitude,
    longitude: location.longitude,
    serviceArea: normalizeServiceArea(location.serviceArea),
    phone: location.phone,
    websiteUrl: location.websiteUrl,
    description: location.description,
    socialProfiles: location.socialProfiles,
    regularHours: location.regularHours as ProfileData["regularHours"],
    specialHours: location.specialHours as ProfileData["specialHours"],
    metadata: location.metadata as ProfileData["metadata"],
  };

  return (
    <ProfileClient
      locationId={locationId}
      initialData={profileData}
      canOptimizeDescription={entitlements.features.descriptionOptimizer}
      isGoogleExpired={isGoogleExpired}
      auditIssueCount={auditIssueCount}
    />
  );
}

// ============================================================================
// Page Component
// ============================================================================

export default async function ProfilePage({
  params,
}: ProfilePageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  return (
    <Suspense fallback={<ProfileLoading />}>
      <ProfileDataFetcher locationId={locationId} />
    </Suspense>
  );
}
