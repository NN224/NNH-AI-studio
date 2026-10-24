"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  UploadCloud,
  ImageIcon,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CategoryFilter } from "./_components/category-filter";
import { MediaGrid } from "./_components/media-grid";
import { Lightbox } from "./_components/lightbox";
import { DeleteDialog } from "./_components/delete-dialog";
import { UploadDialog } from "./_components/upload-dialog/upload-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { deletePhoto } from "@/app/actions/media";
import type { MediaRow, MediaCategoryKey } from "./_components/types";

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
    <div className="w-full p-6 pb-24 space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-muted text-muted-foreground shrink-0">
            <ImageIcon className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl font-bold text-foreground tracking-tight">
                {t("photo_gallery")}
              </h2>
              <Badge variant="outline" className="tabular-nums">
                {t("photos_count", { count: mediaList.length })}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("manage_photos_for", { name: locationName })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Header link to Edit logo & cover */}
          <Button variant="outline" size="sm" asChild>
            <Link href={`/dashboard/locations/${locationId}/profile#branding`}>
              {t("edit_logo_cover")}
            </Link>
          </Button>

          {/* The page's one main action. */}
          <Button
            type="button"
            size="sm"
            disabled={isGoogleExpired}
            onClick={() => {
              if (!isGoogleExpired) setIsUploadOpen(true);
            }}
          >
            <UploadCloud className="h-4 w-4" />
            <span>{t("upload_photos")}</span>
          </Button>
        </div>
      </div>

      {/* Expired Google Connection Banner */}
      {isGoogleExpired && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 p-4 rounded-lg bg-warning-bg/10 border border-warning-border/20 text-warning text-sm"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="size-4 text-warning shrink-0" />
            <span dir="auto" className="truncate text-xs sm:text-sm">
              {t("expired_banner_text")}
            </span>
          </div>
          <Button variant="outline" size="sm" asChild className="shrink-0">
            <Link href="/dashboard/settings?tab=connected">
              {t("expired_banner_reconnect")}
            </Link>
          </Button>
        </div>
      )}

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
