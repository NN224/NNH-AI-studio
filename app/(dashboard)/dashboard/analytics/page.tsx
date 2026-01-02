import { AnalyticsClient } from "./analytics-client";
import { getLocationsAction } from "@/app/actions/locations";

interface AnalyticsPageProps {
  searchParams: Promise<{
    locationId?: string;
  }>;
}

export default async function AnalyticsPage({ searchParams }: AnalyticsPageProps) {
  const params = await searchParams;

  // Get user's locations
  const locationsResult = await getLocationsAction({});

  const locations = locationsResult.data?.locations.map((loc) => ({
    id: loc.id,
    name: loc.locationName || "Unnamed Location",
  })) || [];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <AnalyticsClient
        locations={locations}
        initialLocationId={params.locationId}
      />
    </div>
  );
}
