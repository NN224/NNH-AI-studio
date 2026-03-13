import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { MediaClient } from "./media-client";
import { MediaUploader } from "@/components/locations/media-uploader";
import { BulkMediaUploader } from "@/components/locations/bulk-media-uploader";
import { Button } from "@/components/ui/button";
import { ImageIcon, UploadCloud } from "lucide-react";
import { Suspense } from "react";
import MediaLoading from "./loading";

export const metadata: Metadata = {
  title: "Media & Brand Assets | NNH AI Studio",
};

interface MediaPageProps {
  params: Promise<{
    id: string;
  }>;
}

async function MediaDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  const t = await getTranslations("media");

  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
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
    <div className="p-6 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/20">
            <ImageIcon className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              {t("photo_gallery")}
            </h2>
            <p className="text-sm text-zinc-400 mt-0.5">
              {t("manage_photos_for", { name: location.locationName })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <BulkMediaUploader locationId={location.id} category="ADDITIONAL" />
          <MediaUploader
            locationId={location.id}
            category="ADDITIONAL"
            title={t("upload_photo")}
            description={t("add_new_photo")}
            trigger={
              <Button className="gap-2 shadow-[0_0_20px_rgba(255,107,0,0.25)] hover:shadow-[0_0_30px_rgba(255,107,0,0.35)] transition-shadow">
                <UploadCloud className="h-4 w-4" />
                {t("upload_photo")}
              </Button>
            }
          />
        </div>
      </div>

      {/* Gallery */}
      <MediaClient location={location} />
    </div>
  );
}

export default async function MediaPage({
  params,
}: MediaPageProps): Promise<React.JSX.Element> {
  const { id } = await params;

  return (
    <Suspense fallback={<MediaLoading />}>
      <MediaDataFetcher locationId={id} />
    </Suspense>
  );
}
