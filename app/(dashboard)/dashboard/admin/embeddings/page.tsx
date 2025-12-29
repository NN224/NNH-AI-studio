import { getLocationsAction } from "@/app/actions/locations";
import { EmbeddingManagement } from "@/components/admin/embedding-management";

export default async function AdminEmbeddingsPage() {
  // Get user's locations
  const locationsResult = await getLocationsAction({});

  if (!locationsResult.data || locationsResult.data.locations.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Embedding Management</h1>
          <p className="text-muted-foreground">
            Manage vector embeddings for semantic search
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
        <h1 className="text-3xl font-bold tracking-tight">Embedding Management</h1>
        <p className="text-muted-foreground">
          Manage vector embeddings for semantic search
        </p>
      </div>

      <EmbeddingManagement locationId={primaryLocation.id} />
    </div>
  );
}
