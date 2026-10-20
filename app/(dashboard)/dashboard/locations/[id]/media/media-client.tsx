"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  UploadCloud,
  ImageIcon,
  AlertCircle,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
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
        err instanceof Error
          ? err.message
          : t("delete_unexpected_error"),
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
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/20 text-primary shrink-0">
            <ImageIcon className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl font-bold text-white tracking-tight">
                {t("photo_gallery")}
              </h2>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700/50">
                {t("photos_count", { count: mediaList.length })}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              {t("manage_photos_for", { name: locationName })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Header link to Edit logo & cover */}
          <Button
            variant="outline"
            size="sm"
            asChild
            className="h-9 px-3 text-xs border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:text-white hover:bg-zinc-800 gap-1.5"
          >
            <Link href={`/dashboard/locations/${locationId}/profile#branding`}>
              <Sparkles className="h-3.5 w-3.5 text-zinc-400" />
              <span>{t("edit_logo_cover")}</span>
            </Link>
          </Button>

          <Button
            type="button"
            disabled={isGoogleExpired}
            onClick={() => {
              if (!isGoogleExpired) setIsUploadOpen(true);
            }}
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_rgba(255,107,0,0.25)] hover:shadow-[0_0_30px_rgba(255,107,0,0.35)] transition-shadow text-xs font-semibold h-9 px-4 disabled:opacity-50 disabled:pointer-events-none"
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
          className="flex items-center justify-between gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-sm"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="size-4 text-amber-400 shrink-0" />
            <span dir="auto" className="truncate text-xs sm:text-sm">
              {t("expired_banner_text")}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="shrink-0 h-8 text-xs border-amber-500/30 text-amber-300 hover:bg-amber-500/20 hover:text-amber-100"
          >
            <Link href="/dashboard/settings?tab=connected">
              {t("expired_banner_reconnect")}
            </Link>
          </Button>
        </div>
      )}

      {/* Global Error Banner */}
      {actionError && (
        <Alert
          variant="destructive"
          className="bg-red-950/40 border-red-900/60 text-red-200"
        >
          <AlertCircle className="h-4 w-4 text-red-400" />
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
          isFiltered={activeCategory !== "ALL" && mediaList.length > 0}
          onUploadClick={() => {
            if (!isGoogleExpired) setIsUploadOpen(true);
          }}
          onClearFilter={() => setActiveCategory("ALL")}
          canUpload={!isGoogleExpired}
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
