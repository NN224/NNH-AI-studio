import { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { MediaClient } from "./media-client";
import { MediaUploader } from "@/components/locations/media-uploader";
import { Button } from "@/components/ui/button";
import { ImageIcon, UploadCloud } from "lucide-react";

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
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Photo Gallery</h2>
            <p className="text-sm text-zinc-500">
              Manage photos for {location.locationName}
            </p>
          </div>
        </div>

        <MediaUploader
          locationId={location.id}
          category="ADDITIONAL"
          title="Upload Photo"
          description="Add a new photo to your gallery"
          trigger={
            <Button className="gap-2">
              <UploadCloud className="h-4 w-4" />
              Upload Photo
            </Button>
          }
        />
      </div>

      {/* Gallery */}
      <MediaClient location={location} />
    </div>
  );
}
