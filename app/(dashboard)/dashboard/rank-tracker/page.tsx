// app/(dashboard)/dashboard/rank-tracker/page.tsx
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getLocationsAction } from "@/app/actions/locations";

export default async function RankTrackerPage() {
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
          <h1 className="text-2xl font-bold mb-2">Rank Tracker</h1>
          <p className="text-muted-foreground">
            Failed to load locations. Please try again.
          </p>
        </div>
      </div>
    );
  }

  const locations = locationsResult.data.locations || [];

  // If no locations, redirect to locations page
  if (locations.length === 0) {
    redirect("/dashboard/locations");
  }

  // If only one location, redirect directly to its rank tracker
  if (locations.length === 1) {
    redirect(`/dashboard/locations/${locations[0].id}/rank-tracker`);
  }

  // If multiple locations, redirect to locations page with a note
  // (or we could create a location selector here)
  redirect("/dashboard/locations");
}

