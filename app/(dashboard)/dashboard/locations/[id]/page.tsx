import { getLocation } from "@/app/data/locations";
import { getDailyBriefData, getAiLearningStats } from "@/app/data/overview";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { LocationOverviewClient } from "./overview-client";
import { createClient } from "@/lib/supabase/server";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

// UUID validation regex
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(id: string): boolean {
  return typeof id === "string" && UUID_REGEX.test(id);
}

// Dynamic Metadata - Shows location name in browser tab
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;

  // SECURITY: Avoid leaking location data to unauthenticated users
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      title: "Overview | NNH AI Studio",
      description: "Your AI-powered business management dashboard",
    };
  }

  // Skip DB query if invalid UUID
  if (!isValidUUID(id)) {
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

export default async function LocationDashboardPage({ params }: PageProps) {
  const { id: locationId } = await params;

  // Early validation - avoid unnecessary DB queries
  if (!isValidUUID(locationId)) {
    notFound();
  }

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
