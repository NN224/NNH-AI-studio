import { redirect } from "next/navigation";
import { getOrSyncLocationsAction } from "@/app/actions/locations";
import { BusinessInfoLocationSelector } from "./client";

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

  // If only one location, redirect directly to its business info
  if (locations && locations.length === 1) {
    redirect(`/dashboard/locations/${locations[0].id}/business-info`);
  }

  return (
    <BusinessInfoLocationSelector 
      locations={locations || []} 
      error={error} 
    />
  );
}
