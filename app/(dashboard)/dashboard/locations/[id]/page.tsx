import { getLocation } from "@/app/data/locations";
import { getDailyBriefData, getAiLearningStats } from "@/app/data/overview";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { LocationOverviewClient } from "./overview-client";

export const metadata: Metadata = {
  title: "Overview | NNH AI Studio",
  description: "Your AI-powered business management dashboard",
};

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function LocationDashboardPage({ params }: PageProps) {
  const { id: locationId } = await params;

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
