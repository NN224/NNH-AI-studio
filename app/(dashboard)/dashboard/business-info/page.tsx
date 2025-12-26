import { redirect } from "next/navigation";
import { getOrSyncLocationsAction } from "@/app/actions/locations";
import { BusinessInfoLocationSelector, type BusinessInfoLocation } from "./client";

export default async function BusinessInfoPage() {
  const result = await getOrSyncLocationsAction({});

  if (!result.success || !result.data) {
    return (
      <BusinessInfoLocationSelector 
        locations={[]} 
        error={result.error || "Failed to load locations"} 
      />
    );
  }

  const { locations, error } = result.data;

  const safeLocations: BusinessInfoLocation[] = (locations || []).map((loc) => ({
    id: loc.id,
    locationName: loc.locationName,
    primaryCategory: loc.primaryCategory || null,
    address: loc.address
      ? {
          addressLines: loc.address.addressLines || null,
          locality: loc.address.locality || null,
          administrativeArea: loc.address.administrativeArea || null,
          postalCode: loc.address.postalCode || null,
          regionCode: loc.address.regionCode || null,
        }
      : null,
    metadata: loc.metadata
      ? {
          logoUrl: loc.metadata.logoUrl || null,
        }
      : null,
    averageRating:
      typeof loc.averageRating === "number"
        ? loc.averageRating
        : loc.averageRating
          ? Number(loc.averageRating)
          : null,
    websiteUrl: loc.websiteUrl || null,
  }));

  // If only one location, redirect directly to its business info
  if (safeLocations.length === 1) {
    redirect(`/dashboard/locations/${safeLocations[0].id}/business-info`);
  }

  return (
    <BusinessInfoLocationSelector 
      locations={safeLocations} 
      error={error} 
    />
  );
}
