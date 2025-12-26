import { redirect } from "next/navigation";
import { getOrSyncLocationsAction } from "@/app/actions/locations";
import { BusinessInfoLocationSelector, type BusinessInfoLocation } from "./client";

type LocationsActionResult = Awaited<ReturnType<typeof getOrSyncLocationsAction>>;
type RawLocation = NonNullable<
  LocationsActionResult["data"]
> extends { locations: (infer Item)[] }
  ? Item
  : never;

const mapLocationToBusinessInfo = (loc: RawLocation): BusinessInfoLocation => {
  const address =
    loc.address && typeof loc.address === "object"
      ? {
          addressLines: Array.isArray(loc.address.addressLines)
            ? loc.address.addressLines
            : null,
          locality: loc.address.locality || "",
          administrativeArea: loc.address.administrativeArea || "",
          postalCode: loc.address.postalCode || "",
          regionCode: loc.address.regionCode || "",
        }
      : null;

  const metadata =
    loc.metadata && typeof loc.metadata === "object"
      ? {
          logoUrl: loc.metadata.logoUrl || null,
        }
      : null;

  const averageRating =
    typeof loc.averageRating === "number"
      ? loc.averageRating
      : loc.averageRating
        ? Number(loc.averageRating)
        : null;

  return {
    id: loc.id,
    locationName: loc.locationName,
    primaryCategory: loc.primaryCategory || null,
    address,
    metadata,
    averageRating,
    websiteUrl: loc.websiteUrl || null,
  };
};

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

  const safeLocations: BusinessInfoLocation[] = (locations || []).map(mapLocationToBusinessInfo);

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
