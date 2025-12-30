import { getLocationsAction } from "@/app/actions/locations";
import { EmbeddingManagementWithSelector } from "@/components/admin/embedding-management-with-selector";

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

  const locations = locationsResult.data.locations.map(loc => ({
    id: loc.id,
    name: loc.locationName || "Unknown Location",
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Embedding Management</h1>
        <p className="text-muted-foreground">
          Manage vector embeddings for semantic search
        </p>
      </div>

      <EmbeddingManagementWithSelector locations={locations} />
    </div>
  );
}
