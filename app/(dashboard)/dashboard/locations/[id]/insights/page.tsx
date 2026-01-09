import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { InsightsClient } from "./insights-client";
import { getLocationInsightsAction } from "@/app/actions/location-insights";

export const metadata = {
  title: "Insights & Rankings | NNH AI Studio",
  description: "Track your rankings and performance analytics",
};

interface InsightsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function InsightsPage({ params }: InsightsPageProps) {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const { id: locationId } = await params;

  // Fetch initial data
  const result = await getLocationInsightsAction({ locationId, days: 30 });

  if (!result.success || !result.data) {
    return (
      <div className="flex flex-col h-full items-center justify-center p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Insights & Rankings</h1>
          <p className="text-muted-foreground">
            {result.error || "Failed to load insights. Please try again."}
          </p>
        </div>
      </div>
    );
  }

  return <InsightsClient locationId={locationId} initialData={result.data} />;
}
