import {
  getLocations,
  getLocationLimit,
  getLocationsPerformanceSummary,
} from "@/app/data/locations";
import { LocationsContainer } from "./_components/locations-container/locations-container";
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
  const [data, locationLimit] = await Promise.all([
    getLocations(),
    getLocationLimit(),
  ]);

  if (!data) {
    redirect("/login");
  }

  const locationIds = data.locations.map((loc) => loc.id);
  const performanceMap = await getLocationsPerformanceSummary(locationIds);

  return (
    <LocationsContainer
      initialLocations={data.locations}
      hasGoogleAccount={data.hasGoogleAccount}
      isSyncing={false}
      locationLimit={locationLimit}
      performanceMap={performanceMap}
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
