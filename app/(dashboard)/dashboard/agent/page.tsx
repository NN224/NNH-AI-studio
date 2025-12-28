// app/(dashboard)/dashboard/agent/page.tsx
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getLocationsAction } from "@/app/actions/locations";
import { AgentPageClient } from "./agent-client";

export default async function AgentPage() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  // Fetch user's locations
  const locationsResult = await getLocationsAction({});

  if (!locationsResult.success || !locationsResult.data) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold mb-2">AI Manager</h1>
          <p className="text-muted-foreground">
            Failed to load locations. Please try again.
          </p>
        </div>
      </div>
    );
  }

  const locations = locationsResult.data.locations || [];
  const primaryLocationId = locations.length > 0 ? locations[0].id : undefined;

  return (
    <AgentPageClient
      locations={locations}
      primaryLocationId={primaryLocationId}
    />
  );
}

