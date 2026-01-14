import { getLocation } from "@/app/data/locations"; // Import from DAL
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { LocationOverviewClient } from "./overview-client";

export const metadata: Metadata = {
  title: "AI Agent | NNH AI Studio",
  description: "Chat with your AI assistant to manage your business",
};

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function LocationDashboardPage({ params }: PageProps) {
  const { id: locationId } = await params;

  // ✅ Direct database call using DAL (cached via React cache)
  const location = await getLocation(locationId);

  // Handle not found - Next.js will display 404 page
  if (!location) {
    notFound();
  }

  // Pass location data to Client Component for interactivity
  return <LocationOverviewClient location={location} />;
}
