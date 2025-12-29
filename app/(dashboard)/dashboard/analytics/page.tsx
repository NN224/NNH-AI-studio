import { AnalyticsDashboard } from "@/components/analytics/analytics-dashboard";
import { getLocationsAction } from "@/app/actions/locations";

export default async function AnalyticsPage() {
  // Get user's locations
  const locationsResult = await getLocationsAction({});

  if (!locationsResult.data || locationsResult.data.locations.length === 0) {
    // TODO: Handle no locations case
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
          <p className="text-muted-foreground">
            Track your AI Agent performance and optimize its effectiveness
          </p>
        </div>
        <div className="text-center py-12">
          <p className="text-muted-foreground">No locations found. Please add a location first.</p>
        </div>
      </div>
    );
  }

  // Use the first location for now (TODO: Add location selector)
  const primaryLocation = locationsResult.data.locations[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground">
          Track your AI Agent performance and optimize its effectiveness
        </p>
      </div>

      <AnalyticsDashboard locationId={primaryLocation.id} />
    </div>
  );
}
