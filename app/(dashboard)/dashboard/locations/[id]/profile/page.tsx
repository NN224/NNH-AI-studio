import type React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { getEntitlements } from "@/app/data/subscription";
import { getLocationMedia } from "@/app/data/media";
import { getCategorySuggestions } from "@/app/data/category-suggestions";
import { getProfileCompleteness } from "@/app/data/profile-completeness";
import { countSetAttributes } from "@/lib/profile/completeness";
import { normalizeServiceArea } from "@/lib/profile/service-area";
import { sanitizeUrl } from "@/lib/utils";
import type { LocationDetail } from "@/app/data/locations";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { ProfileClient } from "./profile-client";
import type { ProfileData } from "./hooks/use-profile-data";
import { AttributesClient } from "./_components/attributes/attributes-client";
import { MediaClient } from "./_components/media/media-client";

interface ProfilePageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Profile | NNH AI Studio",
  description: "Manage your Google Business Profile",
};

function toProfileData(location: LocationDetail): ProfileData {
  return {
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
}

/** Google's attribute catalogue is per country; the UAE is the fallback market. */
function regionCodeOf(location: LocationDetail): string {
  const address = location.address as { regionCode?: string | null } | null;
  const code = address?.regionCode?.trim() ?? "";
  return code !== "" ? code : "AE";
}

/** The Profile tab: how customers see the place, what is missing, and every editor. */
export default async function ProfilePage({
  params,
}: ProfilePageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;
  const [profile, entitlements, accountRows, mediaRows, attrRows, suggestions] =
    await Promise.all([
      getProfileCompleteness(locationId),
      getEntitlements(),
      db
        .select({ status: googleAccounts.status })
        .from(googleAccounts)
        .innerJoin(locations, eq(locations.accountId, googleAccounts.id))
        .where(eq(locations.id, locationId))
        .limit(1),
      getLocationMedia(locationId),
      db
        .select({ attributes: locations.attributes })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1),
      getCategorySuggestions(locationId),
    ]);

  if (profile === null || mediaRows === null) {
    notFound();
  }

  const { location, facts, completeness } = profile;
  const attributes = attrRows[0]?.attributes ?? null;
  const isGoogleExpired =
    (accountRows[0]?.status ?? "disconnected") !== "connected";
  const rating = parseFloat(location.averageRating ?? "");

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10">
      <ProfileClient
        locationId={locationId}
        initialData={toProfileData(location)}
        canOptimizeDescription={entitlements.features.descriptionOptimizer}
        isGoogleExpired={isGoogleExpired}
        completeness={completeness}
        facts={{
          rating: rating > 0 ? rating : null,
          reviewCount: location.totalReviewCount ?? 0,
          coverUrl: facts.coverUrl ?? location.coverUrl,
          logoUrl: facts.logoUrl ?? location.logoUrl,
          photoUrls: mediaRows
            .map((m) => sanitizeUrl(m.googleUrl))
            .filter((url): url is string => url !== null)
            .slice(0, 5),
          attributeCount: countSetAttributes(attributes),
        }}
        attributeCount={countSetAttributes(attributes)}
        photoCount={facts.photoCount}
        categorySuggestions={suggestions}
        attributesEditor={
          <AttributesClient
            locationId={location.id}
            primaryCategoryId={location.primaryCategoryId}
            regionCode={regionCodeOf(location)}
            isGoogleExpired={isGoogleExpired}
            initialFilter="missing"
          />
        }
        photosEditor={
          <MediaClient
            locationId={location.id}
            locationName={location.locationName}
            initialMedia={mediaRows}
            isGoogleExpired={isGoogleExpired}
          />
        }
      />
    </div>
  );
}
