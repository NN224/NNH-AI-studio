import { redirect } from "next/navigation";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getLocation } from "@/app/data/locations";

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

export default async function LocationRootPage({ params }: PageProps) {
  try {
    const { id } = await params;

    // Validate UUID before redirect
    if (!id || !isValidUUID(id)) {
      redirect("/dashboard/locations");
    }

    redirect(`/dashboard/locations/${id}/overview`);
  } catch (error) {
    console.error("Failed to process location redirect:", error);
    redirect("/dashboard/locations");
  }
}
