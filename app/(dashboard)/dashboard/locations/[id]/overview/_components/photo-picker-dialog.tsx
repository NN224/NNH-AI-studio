"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { getLocationPhotos } from "@/app/actions/overview";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/**
 * Photo Picker Dialog
 */
export function PhotoPickerDialog({
  locationId,
  currentImageUrl,
  onSelect,
}: {
  locationId: string;
  currentImageUrl: string | null;
  onSelect: (url: string | null) => void;
}): React.JSX.Element {
  const t = useTranslations("daily_brief");
  const tCommon = useTranslations("common");
  const [photos, setPhotos] = useState<
    { id: string; url: string; category: string | null }[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const loadPhotos = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await getLocationPhotos({ locationId });
      if (result.success && result.data && Array.isArray(result.data.data)) {
        setPhotos(result.data.data);
      } else {
        toast.error(t("failed_to_load_photos"));
      }
    } catch {
      toast.error(t("failed_to_load_photos"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelect = (url: string): void => {
    onSelect(url);
    setIsOpen(false);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          void loadPhotos();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="text-xs gap-1.5">
          <RefreshCw className="size-3" />
          {(currentImageUrl ?? "") !== "" ? t("change_photo") : t("add_photo")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{t("pick_photo")}</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="size-6 animate-spin text-ui-6" />
          </div>
        ) : photos.length === 0 ? (
          <div className="text-center py-8 space-y-3">
            <p className="text-sm text-ui-6">{t("no_photos_available")}</p>
            <Button asChild size="sm" variant="outline" className="text-xs">
              <Link href={`/dashboard/locations/${locationId}/profile#photos`}>
                {t("upload_photos")}
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-8 max-h-[700px] overflow-y-auto p-6">
            {photos.map((photo) => (
              <Button
                key={photo.id}
                type="button"
                variant="ghost"
                size="auto"
                onClick={() => handleSelect(photo.url)}
                className="relative h-48 w-full overflow-hidden hover:opacity-95"
              >
                <Image
                  src={photo.url}
                  alt={photo.category ?? tCommon("business_photo_alt")}
                  fill
                  className="object-cover object-center"
                  sizes="50vw"
                />
                {(photo.category ?? "") !== "" && (
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-ui-1/90 via-ui-1/60 to-transparent pt-8 pb-3">
                    <span className="block text-ui-12 text-sm font-medium px-4">
                      {(photo.category ?? "").replace("_", " ")}
                    </span>
                  </div>
                )}
              </Button>
            ))}
          </div>
        )}
        {(currentImageUrl ?? "") !== "" && (
          <Button
            variant="ghost"
            size="sm"
            className="text-danger hover:text-danger w-full"
            onClick={() => {
              onSelect(null);
              setIsOpen(false);
            }}
          >
            <Trash2 className="size-3 me-1.5" />
            {t("remove_photo")}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
