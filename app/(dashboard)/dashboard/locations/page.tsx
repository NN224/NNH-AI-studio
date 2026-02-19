import { getLocations } from "@/app/data/locations";
import { LocationsContainer } from "@/components/locations";
import { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Locations | NNH AI Studio",
};

export default async function LocationsPage(): Promise<React.ReactElement> {
  // Direct database call using DAL (cached via React cache)
  // DAL now returns properly typed JSONB fields
  const data = await getLocations();

  // Handle unauthenticated state
  if (!data) {
    redirect("/login");
  }

  return (
    <LocationsContainer
      initialLocations={data.locations}
      hasGoogleAccount={data.hasGoogleAccount}
      isSyncing={false}
    />
  );
}
