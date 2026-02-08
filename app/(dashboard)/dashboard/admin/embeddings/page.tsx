import { getAllLocationsForAdminAction } from "@/app/actions/locations";
import { EmbeddingManagementWithSelector } from "@/components/admin/embedding-management-with-selector";

export const dynamic = "force-dynamic";

export default async function AdminEmbeddingsPage(): Promise<React.JSX.Element> {
  // Get ALL locations (Admin only)
  const locationsResult = await getAllLocationsForAdminAction({});

  if (!locationsResult.success) {
    const errorMessage = locationsResult.error ?? "";
    const displayError =
      errorMessage.trim() === "" ? "Unauthorized access" : errorMessage;

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Embedding Management
          </h1>
          <p className="text-muted-foreground">
            Manage vector embeddings for semantic search
          </p>
        </div>
        <div className="text-center py-12">
          <p className="text-destructive">{displayError}</p>
        </div>
      </div>
    );
  }

  if (!locationsResult.data || locationsResult.data.locations.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Embedding Management
          </h1>
          <p className="text-muted-foreground">
            Manage vector embeddings for semantic search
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

  // Include account email in display name for admin
  const locations = locationsResult.data.locations.map((loc) => ({
    id: loc.id,
    name: `${loc.name} (${loc.accountEmail})`,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Embedding Management
        </h1>
        <p className="text-muted-foreground">
          Manage vector embeddings for semantic search (All Accounts)
        </p>
      </div>

      <EmbeddingManagementWithSelector locations={locations} />
    </div>
  );
}
