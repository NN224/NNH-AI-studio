import { getOrSyncLocationsAction } from "@/app/actions/locations";
import { LocationsContainer } from "@/components/locations";

export default async function LocationsPage() {
  const { locations, hasGoogleAccount, error, errorCode } = await getOrSyncLocationsAction();

  return (
    <LocationsContainer
      initialLocations={locations}
      hasGoogleAccount={hasGoogleAccount ?? false}
      error={error}
      errorCode={errorCode}
    />
  );
}
