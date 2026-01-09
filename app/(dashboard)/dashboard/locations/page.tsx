import { getOrSyncLocationsAction } from "@/app/actions/locations";
import { LocationsContainer } from "@/components/locations";

export const dynamic = "force-dynamic";

// Helper function to identify specific error types from error messages
function getErrorCode(
  errorMessage?: string,
): "TOKEN_EXPIRED" | "NO_GOOGLE_ACCOUNT" | "SYNC_ERROR" {
  if (!errorMessage) return "SYNC_ERROR";

  // Exact error message matching to avoid false positives
  const tokenExpiredMessages = [
    "Your Google account connection has expired. Please reconnect.",
    "Google token expired. Please reconnect your Google account.",
    "Invalid access token. Please reconnect your Google account.",
  ];

  const noGoogleAccountMessages = [
    "No Google account connected. Please connect your Google Business Profile first.",
  ];

  if (tokenExpiredMessages.includes(errorMessage)) {
    return "TOKEN_EXPIRED";
  }

  if (noGoogleAccountMessages.includes(errorMessage)) {
    return "NO_GOOGLE_ACCOUNT";
  }

  return "SYNC_ERROR";
}

export default async function LocationsPage() {
  const result = await getOrSyncLocationsAction({});

  if (!result.success) {
    return (
      <LocationsContainer
        initialLocations={[]}
        hasGoogleAccount={false}
        error={result.error || "Failed to load locations"}
        errorCode={getErrorCode(result.error)}
      />
    );
  }

  const data = result.data;
  if (!data) {
    return (
      <LocationsContainer
        initialLocations={[]}
        hasGoogleAccount={false}
        error="No data returned"
      />
    );
  }

  return (
    <LocationsContainer
      initialLocations={data.locations}
      hasGoogleAccount={data.hasGoogleAccount ?? false}
      isSyncing={data.isSyncing ?? false}
    />
  );
}
