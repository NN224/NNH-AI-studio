import { redirect } from "next/navigation";
import { Metadata } from "next";
import { getCachedAuth } from "@/lib/auth";
import { getLocation } from "@/app/data/locations";
import { isValidUUID } from "@/lib/utils/validation";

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
  const { isAuthenticated } = await getCachedAuth();

  if (!isAuthenticated) {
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

export default async function LocationRootPage({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const { id } = await params;

  // Validate UUID before redirect
  if (!id || !isValidUUID(id)) {
    redirect("/dashboard/locations");
  }

  redirect(`/dashboard/locations/${id}/overview`);
}
