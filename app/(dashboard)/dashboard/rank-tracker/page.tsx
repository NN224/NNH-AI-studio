// app/(dashboard)/dashboard/rank-tracker/page.tsx
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getAllKeywordsAction } from "@/app/actions/seo-rankings";
import { SEORankingsClient } from "./seo-rankings-client";

export const metadata = {
  title: "SEO Rankings | NNH AI Studio",
  description: "Track your Google search rankings across all locations",
};

interface SEORankingsPageProps {
  searchParams: Promise<{
    location?: string;
  }>;
}

export default async function SEORankingsPage({ searchParams }: SEORankingsPageProps) {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  // Get search params
  const params = await searchParams;
  const locationFilter = params.location;

  // Fetch all keywords with stats
  const result = await getAllKeywordsAction({
    locationId: locationFilter,
  });

  if (!result.success || !result.data) {
    return (
      <div className="flex flex-col h-[calc(100vh-7rem)] items-center justify-center">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold mb-2">SEO Rankings</h1>
          <p className="text-muted-foreground">
            {result.error || "Failed to load rankings. Please try again."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <SEORankingsClient
      initialKeywords={result.data.keywords}
      initialStats={result.data.stats}
      locations={result.data.locations}
      initialLocationFilter={locationFilter}
    />
  );
}
