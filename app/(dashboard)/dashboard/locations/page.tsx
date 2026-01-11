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

  return (
    <LocationsContainer
      initialLocations={data.locations}
      hasGoogleAccount={data.hasGoogleAccount}
      isSyncing={false} // Sync state will be handled via Client Component polling
    />
  );
}
