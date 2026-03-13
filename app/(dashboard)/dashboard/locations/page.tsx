import { getLocations } from "@/app/data/locations";
import { LocationsContainer } from "@/components/locations";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import LocationsLoading from "./loading";

export const metadata: Metadata = {
  title: "Locations | NNH AI Studio",
};

/**
 * Async Server Component that fetches and renders locations.
 * Wrapped in Suspense at the page level for streaming.
 */
async function LocationsDataFetcher(): Promise<React.ReactElement> {
  const data = await getLocations();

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

export default function LocationsPage(): React.ReactElement {
  return (
    <Suspense fallback={<LocationsLoading />}>
      <LocationsDataFetcher />
    </Suspense>
  );
}
