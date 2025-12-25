import { redirect } from "next/navigation";
import { getOrSyncLocationsAction } from "@/app/actions/locations";
import { BusinessInfoLocationSelector } from "./client";

export default async function BusinessInfoPage() {
  const { locations, error } = await getOrSyncLocationsAction();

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
