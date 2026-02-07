import { redirect } from "next/navigation";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getLocation } from "@/app/data/locations";
import { logger } from "@/lib/logger";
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
  try {
    const { id } = await params;

    // Validate UUID before redirect
    if (!id || !isValidUUID(id)) {
      redirect("/dashboard/locations");
    }

    redirect(`/dashboard/locations/${id}/overview`);
  } catch (error) {
    logger.error({
      action: "locationRootPageRedirect",
      error:
        error instanceof Error
          ? error.message
          : "Failed to process location redirect",
      stack: error instanceof Error ? error.stack : undefined,
      locationId: "unknown",
    });
    redirect("/dashboard/locations");
  }
}
