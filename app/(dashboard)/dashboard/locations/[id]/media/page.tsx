import { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { MediaClient } from "./media-client";
import { MediaUploader } from "@/components/locations/media-uploader";
import { Button } from "@/components/ui/button";
import { UploadCloud } from "lucide-react";

export const metadata: Metadata = {
  title: "Media & Brand Assets | NNH AI Studio",
};

interface MediaPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function MediaPage({ params }: MediaPageProps) {
  const { id } = await params;

  // 1. Fetch Location Data (Database Strategy for Speed)
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, id),
    columns: {
      id: true,
      locationName: true,
      logoUrl: true,
      coverUrl: true,
      googleLocationId: true,
    },
  });

  if (!location) {
    return notFound();
  }

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Media Library</h2>
        <MediaUploader
          locationId={location.id}
          category="ADDITIONAL"
          title="Upload Photo"
          description="Add a new photo to your gallery"
          trigger={
            <Button>
              <UploadCloud className="mr-2 h-4 w-4" />
              Upload Photo
            </Button>
          }
        />
      </div>

      {/* 2. Handover to Client Component for Interactivity */}
      <MediaClient location={location} />
    </div>
  );
}
