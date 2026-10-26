"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { UploadCloud, ImageIcon, AlertCircle } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CategoryFilter } from "./category-filter";
import { MediaGrid } from "./media-grid";
import { Lightbox } from "./lightbox";
import { DeleteDialog } from "./delete-dialog";
import { UploadDialog } from "./upload-dialog/upload-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { deletePhoto } from "@/app/actions/media";
import type { MediaRow, MediaCategoryKey } from "./types";

interface MediaClientProps {
  locationId: string;
  locationName: string;
  initialMedia: MediaRow[];
  isGoogleExpired: boolean;
}

export function MediaClient({
  locationId,
  locationName,
  initialMedia,
  isGoogleExpired,
}: MediaClientProps): React.JSX.Element {
  const t = useTranslations("media_tab");

  const [mediaList, setMediaList] = useState<MediaRow[]>(initialMedia);
  const [activeCategory, setActiveCategory] = useState<MediaCategoryKey>("ALL");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [photoToDelete, setPhotoToDelete] = useState<MediaRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Filtered items based on active category
  const filteredItems =
    activeCategory === "ALL"
      ? mediaList
      : mediaList.filter(
          (item) => item.category?.toUpperCase() === activeCategory,
        );
  const isFiltered = activeCategory !== "ALL" && mediaList.length > 0;

  // Handle new uploaded photo from UploadDialog
  const handlePhotoUploaded = (newMedia: MediaRow): void => {
    setMediaList((prev) => [newMedia, ...prev]);
  };

  // Handle delete confirmation
  const handleConfirmDelete = async (): Promise<void> => {
    if (!photoToDelete || isGoogleExpired) return;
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
        // If current lightbox photo was deleted, close lightbox
        if (
          lightboxIndex !== null &&
          filteredItems[lightboxIndex]?.id === photoToDelete.id
        ) {
          setLightboxIndex(null);
        }
        setPhotoToDelete(null);
      } else {
        setActionError(res.error || t("delete_error_fallback"));
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : t("delete_unexpected_error"),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex items-start justify-between gap-4">
        <SectionHeader
          title={t("photo_gallery")}
          description={t("manage_photos_for", { name: locationName })}
        />
        {/* The section's one main action. */}
        <Button
          id="profile-upload-photo"
          type="button"
          size="sm"
          className="shrink-0"
          disabled={isGoogleExpired}
          onClick={() => {
            if (!isGoogleExpired) setIsUploadOpen(true);
          }}
        >
          <UploadCloud className="h-4 w-4" />
          <span>{t("upload_photos")}</span>
        </Button>
      </div>

      {/* Global Error Banner */}
      {actionError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="text-sm font-semibold">
            {t("error_alert_title")}
          </AlertTitle>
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
          bordered
          className="min-h-[320px]"
          icon={ImageIcon}
          title={t("empty_title")}
          description={
            isFiltered ? t("empty_category_desc") : t("empty_all_desc")
          }
          actions={
            <>
              {isFiltered && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveCategory("ALL")}
                >
                  {t("category_all")}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsUploadOpen(true)}
                disabled={isGoogleExpired}
              >
                {t("upload_photos")}
              </Button>
            </>
          }
        />
      ) : (
        <MediaGrid
          items={filteredItems}
          onSelectPhoto={(_photo, index) => setLightboxIndex(index)}
          onDeleteRequest={(photo) => {
            if (!isGoogleExpired) setPhotoToDelete(photo);
          }}
          canDelete={!isGoogleExpired}
        />
      )}

      {/* Lightbox Modal */}
      <Lightbox
        items={filteredItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(newIndex) => setLightboxIndex(newIndex)}
        onDeleteRequest={(photo) => {
          if (!isGoogleExpired) setPhotoToDelete(photo);
        }}
        canDelete={!isGoogleExpired}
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
