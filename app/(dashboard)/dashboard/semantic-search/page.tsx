import { getAllLocationsForAdminAction } from "@/app/actions/locations";
import { SemanticSearchWithSelector } from "@/components/semantic-search/semantic-search-with-selector";

export const dynamic = "force-dynamic";

export default async function SemanticSearchPage() {
  // Get ALL locations (Admin view)
  const locationsResult = await getAllLocationsForAdminAction({});

  if (!locationsResult.success) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Semantic Search</h1>
          <p className="text-muted-foreground">
            AI-powered search through reviews and knowledge base
          </p>
        </div>
        <div className="text-center py-12">
          <p className="text-destructive">
            {locationsResult.error || "Unauthorized access"}
          </p>
        </div>
      </div>
    );
  }

  if (!locationsResult.data || locationsResult.data.locations.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Semantic Search</h1>
          <p className="text-muted-foreground">
            AI-powered search through reviews and knowledge base
          </p>
        </div>
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            No locations found in the system.
          </p>
        </div>
      </div>
    );
  }

  // Include account email in display name
  const locations = locationsResult.data.locations.map((loc) => ({
    id: loc.id,
    name: `${loc.name} (${loc.accountEmail})`,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Semantic Search</h1>
        <p className="text-muted-foreground">
          AI-powered search through reviews and knowledge base (All Accounts)
        </p>
      </div>

      <SemanticSearchWithSelector locations={locations} />
    </div>
  );
}
