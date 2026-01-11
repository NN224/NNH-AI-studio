import { getLocations } from "@/app/data/locations"; // Import from DAL
import { LocationsContainer } from "@/components/locations";
import { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Locations | NNH AI Studio",
};

export default async function LocationsPage() {
  // ✅ Direct database call using DAL (cached via React cache)
  const data = await getLocations();

  // Handle unauthenticated state - redirect to login
  // This should rarely happen due to middleware, but handle it gracefully
  if (!data) {
    redirect("/login");
  }

  // Cast JSONB fields from unknown to proper types to match LocationData type
  const locationsWithTypedAddress = data.locations.map((loc) => ({
    ...loc,
    address: loc.address as {
      addressLines?: string[] | null;
      locality?: string | null;
      administrativeArea?: string | null;
      postalCode?: string | null;
      regionCode?: string | null;
    } | null,
    metadata: loc.metadata as
      | {
          mapsUri?: string | null;
          placeId?: string | null;
          logoUrl?: string | null;
          coverUrl?: string | null;
        }
      | null
      | undefined,
    regularHours: loc.regularHours as
      | {
          periods?: Array<{
            openDay: string;
            closeDay: string;
            openTime?: { hours?: number; minutes?: number };
            closeTime?: { hours?: number; minutes?: number };
          }> | null;
        }
      | null
      | undefined,
    additionalCategories: loc.additionalCategories as
      | Array<{
          displayName: string;
          categoryId: string;
        }>
      | null
      | undefined,
    serviceArea: loc.serviceArea as
      | {
          businessType?: string;
          places?: {
            placeInfos?: Array<{ placeName: string }>;
          };
        }
      | null
      | undefined,
    socialProfiles: loc.socialProfiles as
      | {
          facebook?: string | null;
          instagram?: string | null;
          linkedin?: string | null;
          twitter?: string | null;
          youtube?: string | null;
          tiktok?: string | null;
          pinterest?: string | null;
        }
      | null
      | undefined,
  }));

  return (
    <LocationsContainer
      initialLocations={locationsWithTypedAddress}
      hasGoogleAccount={data.hasGoogleAccount}
      isSyncing={false} // Sync state will be handled via Client Component polling
    />
  );
}
