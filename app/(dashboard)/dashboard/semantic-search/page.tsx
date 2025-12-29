import { getLocationsAction } from "@/app/actions/locations";
import { SemanticSearch } from "@/components/semantic-search/semantic-search";

export default async function SemanticSearchPage() {
  // Get user's locations
  const locationsResult = await getLocationsAction({});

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
        <h1 className="text-3xl font-bold tracking-tight">Semantic Search</h1>
        <p className="text-muted-foreground">
          AI-powered search through reviews and knowledge base
        </p>
      </div>

      <SemanticSearch locationId={primaryLocation.id} />
    </div>
  );
}
