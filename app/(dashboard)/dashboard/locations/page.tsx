import { getLocationsAction } from "@/app/actions/locations";
import { LocationsClient } from "./locations-client";

export default async function LocationsPage() {
  const { locations, hasGoogleAccount, error } = await getLocationsAction();

  return (
    <LocationsClient
      initialLocations={locations}
      hasGoogleAccount={hasGoogleAccount ?? true}
      error={error}
    />
  );
}
