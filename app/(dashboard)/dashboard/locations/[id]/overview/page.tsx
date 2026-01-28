import { getLocation } from "@/app/data/locations";
import { getDailyBriefData, getAiLearningStats } from "@/app/data/overview";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { LocationOverviewClient } from "./overview-client";
import { createClient } from "@/lib/supabase/server";
import { Suspense } from "react";
import { OverviewLoading } from "./_components/skeletons";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

// Dynamic Metadata - Shows location name in browser tab
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;

  // SECURITY: Avoid leaking location data to unauthenticated users
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      title: "Overview | NNH AI Studio",
      description: "Your AI-powered business management dashboard",
    };
  }

  const location = await getLocation(id);

  return {
    title: location
      ? `${location.locationName} | NNH AI Studio`
      : "Overview | NNH AI Studio",
    description: location
      ? `Manage ${location.locationName} with AI-powered insights`
      : "Your AI-powered business management dashboard",
  };
}

async function OverviewDataFetcher({ locationId }: { locationId: string }) {
  // Fetch all data in parallel for optimal performance
  const [location, briefData, learningStats] = await Promise.all([
    getLocation(locationId),
    getDailyBriefData(locationId),
    getAiLearningStats(),
  ]);

  // Handle not found - Next.js will display 404 page
  if (!location) {
    notFound();
  }

  // Pass data to Client Component for interactivity
  return (
    <LocationOverviewClient
      location={location}
      briefData={briefData}
      learningStats={learningStats}
    />
  );
}

export default async function LocationDashboardPage({ params }: PageProps) {
  const { id: locationId } = await params;

  return (
    <Suspense fallback={<OverviewLoading />}>
      <OverviewDataFetcher locationId={locationId} />
    </Suspense>
  );
}
