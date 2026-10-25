import type React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { eq } from "drizzle-orm";
import { getLocation, type LocationDetail } from "@/app/data/locations";
import { getEntitlements } from "@/app/data/subscription";
import { getLocationAudit } from "@/app/data/audit";
import { getLocationMedia } from "@/app/data/media";
import { normalizeServiceArea } from "@/lib/profile/service-area";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { Card } from "@/components/ui/card";
import { ProfileClient } from "./profile-client";
import type { ProfileData } from "./hooks/use-profile-data";
import { AttributesClient } from "./_components/attributes/attributes-client";
import { MediaClient } from "./_components/media/media-client";
import { AuditSideColumn } from "./_components/audit-side-column";
import { CollapsibleSection } from "./_components/collapsible-section";
import { SectionNav } from "./_components/section-nav";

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

/** The Profile tab: profile fields, attributes and photos, beside the audit as a sticky compass. */
export default async function ProfilePage({
  params,
}: ProfilePageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;
  const [location, entitlements, audit, accountRows, mediaRows, t] =
    await Promise.all([
      getLocation(locationId),
      getEntitlements(),
      getLocationAudit(locationId),
      db
        .select({ status: googleAccounts.status })
        .from(googleAccounts)
        .innerJoin(locations, eq(locations.accountId, googleAccounts.id))
        .where(eq(locations.id, locationId))
        .limit(1),
      getLocationMedia(locationId),
      getTranslations("location_layout"),
    ]);

  if (!location || mediaRows === null) {
    notFound();
  }

  const isGoogleExpired =
    (accountRows[0]?.status ?? "disconnected") !== "connected";
  const sections = [
    { id: "info", label: t("tab_profile") },
    { id: "attributes", label: t("tab_attributes") },
    { id: "photos", label: t("tab_media") },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <CollapsibleSection id="info">
            <ProfileClient
              locationId={locationId}
              initialData={toProfileData(location)}
              canOptimizeDescription={
                entitlements.features.descriptionOptimizer
              }
              isGoogleExpired={isGoogleExpired}
            />
          </CollapsibleSection>
          <CollapsibleSection id="attributes" previewHeight={520}>
            <AttributesClient
              locationId={location.id}
              primaryCategoryId={location.primaryCategoryId}
              regionCode={regionCodeOf(location)}
              isGoogleExpired={isGoogleExpired}
            />
          </CollapsibleSection>
          <CollapsibleSection id="photos" previewHeight={460}>
            <MediaClient
              locationId={location.id}
              locationName={location.locationName}
              initialMedia={mediaRows}
              isGoogleExpired={isGoogleExpired}
            />
          </CollapsibleSection>
        </div>
        {/* Sticky for the whole page: where you are, how complete the profile is, what to fix */}
        <aside className="order-first space-y-4 lg:order-none lg:sticky lg:top-6 lg:self-start">
          <Card size="compact" className="hidden p-2 lg:flex">
            <SectionNav sections={sections} />
          </Card>
          <AuditSideColumn audit={audit} />
        </aside>
      </div>
    </div>
  );
}
