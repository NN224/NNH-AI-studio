"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { UploadCloud, ImageIcon, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CategoryFilter } from "./_components/category-filter";
import { MediaGrid } from "./_components/media-grid";
import { Lightbox } from "./_components/lightbox";
import { DeleteDialog } from "./_components/delete-dialog";
import { UploadDialog } from "./_components/upload-dialog";
import { EmptyState } from "./_components/empty-state";
import { deletePhoto } from "@/app/actions/media";
import type { MediaRow, MediaCategoryKey } from "./_components/types";

interface MediaClientProps {
  locationId: string;
  locationName: string;
  initialMedia: MediaRow[];
}

export function MediaClient({
  locationId,
  locationName,
  initialMedia,
}: MediaClientProps): React.JSX.Element {
  const t = useTranslations("media_tab");

  const [mediaList, setMediaList] = useState<MediaRow[]>(initialMedia);
  const [activeCategory, setActiveCategory] = useState<MediaCategoryKey>("ALL");
  const [lightboxPhoto, setLightboxPhoto] = useState<MediaRow | null>(null);
  const [photoToDelete, setPhotoToDelete] = useState<MediaRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Filtered items
  const filteredItems =
    activeCategory === "ALL"
      ? mediaList
      : mediaList.filter(
          (item) => item.category?.toUpperCase() === activeCategory,
        );

  // Handle new uploaded photo from UploadDialog
  const handlePhotoUploaded = (newMedia: MediaRow): void => {
    setMediaList((prev) => [newMedia, ...prev]);
  };

  // Handle delete confirmation
  const handleConfirmDelete = async (): Promise<void> => {
    if (!photoToDelete) return;
    setIsDeleting(true);
    setActionError(null);

    try {
      const res = await deletePhoto({
        locationId,
        mediaId: photoToDelete.id,
      });

      if (res.success) {
        setMediaList((prev) =>
          prev.filter((item) => item.id !== photoToDelete.id),
        );
        if (lightboxPhoto?.id === photoToDelete.id) {
          setLightboxPhoto(null);
        }
        setPhotoToDelete(null);
      } else {
        setActionError(res.error || "Failed to delete photo from Google");
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while deleting",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full p-6 pb-24 space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-zinc-800/60">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/20 text-primary">
            <ImageIcon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              {t("photo_gallery")}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {t("manage_photos_for", { name: locationName })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            onClick={() => setIsUploadOpen(true)}
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_rgba(255,107,0,0.25)] hover:shadow-[0_0_30px_rgba(255,107,0,0.35)] transition-shadow text-xs font-semibold h-9 px-4"
          >
            <UploadCloud className="h-4 w-4" />
            <span>{t("upload_photos")}</span>
          </Button>
        </div>
      </div>

      {/* Global Error Banner */}
      {actionError && (
        <Alert
          variant="destructive"
          className="bg-red-950/40 border-red-900/60 text-red-200"
        >
          <AlertCircle className="h-4 w-4 text-red-400" />
          <AlertTitle className="text-sm font-semibold">Error</AlertTitle>
          <AlertDescription className="text-xs">{actionError}</AlertDescription>
        </Alert>
      )}

      {/* Category filter chips */}
      {mediaList.length > 0 && (
        <CategoryFilter
          items={mediaList}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
        />
      )}

      {/* Main Content Area */}
      {filteredItems.length === 0 ? (
        <EmptyState
          isFiltered={activeCategory !== "ALL" && mediaList.length > 0}
          onUploadClick={() => setIsUploadOpen(true)}
          onClearFilter={() => setActiveCategory("ALL")}
        />
      ) : (
        <MediaGrid
          items={filteredItems}
          onSelectPhoto={(photo) => setLightboxPhoto(photo)}
          onDeleteRequest={(photo) => setPhotoToDelete(photo)}
        />
      )}

      {/* Lightbox Modal */}
      <Lightbox
        item={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
        onDeleteRequest={(photo) => setPhotoToDelete(photo)}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteDialog
        item={photoToDelete}
        isOpen={Boolean(photoToDelete)}
        isDeleting={isDeleting}
        onClose={() => setPhotoToDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Upload Dialog */}
      <UploadDialog
        locationId={locationId}
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onPhotoUploaded={handlePhotoUploaded}
      />
    </div>
  );
}
