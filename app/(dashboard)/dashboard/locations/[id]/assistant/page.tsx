import { getLocation } from "@/app/data/locations";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { AssistantClient } from "./assistant-client";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { title: "AI Assistant | NNH AI Studio" };
  }

  const location = await getLocation(id);
  return {
    title: location
      ? `AI Assistant - ${location.locationName} | NNH AI Studio`
      : "AI Assistant | NNH AI Studio",
  };
}

export default async function AssistantPage({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;
  const location = await getLocation(locationId);

  if (!location) {
    notFound();
  }

  return (
    <AssistantClient
      locationId={location.id}
      locationName={location.locationName ?? ""}
      averageRating={Number(location.averageRating ?? 0)}
      totalReviewCount={Number(location.totalReviewCount ?? 0)}
    />
  );
}
