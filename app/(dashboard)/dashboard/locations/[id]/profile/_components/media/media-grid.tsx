"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ZoomIn, Trash2, ImageOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { sanitizeUrl } from "@/lib/utils";
import { categoryLabelKey, type MediaRow } from "./types";
import { isProxiedImageHost } from "@/lib/images/proxied-image-host";

interface MediaGridProps {
  items: MediaRow[];
  onSelectPhoto: (item: MediaRow, index: number) => void;
  onDeleteRequest: (item: MediaRow) => void;
  canDelete?: boolean;
}

export function MediaGrid({
  items,
  onSelectPhoto,
  onDeleteRequest,
  canDelete = true,
}: MediaGridProps): React.JSX.Element {
  const t = useTranslations("media_tab");
  const [failedImageIds, setFailedImageIds] = useState<Set<string>>(new Set());

  const categoryLabel = (category: string | null): string => {
    const key = categoryLabelKey(category);
    return key !== null ? t(key) : (category ?? "").replace(/_/g, " ");
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
      {items.map((item, index) => {
        const safeUrl = sanitizeUrl(item.googleUrl);
        if (!safeUrl) return null;

        const hasFailed = failedImageIds.has(item.id);

        return (
          <div
            key={item.id}
            tabIndex={0}
            role="button"
            aria-label={`${t("view_photo")} ${item.category ? categoryLabel(item.category) : ""}`}
            onClick={() => onSelectPhoto(item, index)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectPhoto(item, index);
              }
            }}
            className="group relative aspect-square rounded-lg overflow-hidden bg-muted cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {/* Image or fallback tile */}
            {hasFailed ? (
              <div className="flex flex-col items-center justify-center h-full w-full text-muted-foreground p-3 text-center">
                <ImageOff className="h-7 w-7 mb-1.5" />
                <span className="text-caption font-medium">
                  {t("image_load_failed")}
                </span>
              </div>
            ) : (
              <Image
                src={safeUrl}
                alt={item.description || t("google_profile_photo_alt")}
                fill
                unoptimized={!isProxiedImageHost(safeUrl)}
                onError={() => {
                  setFailedImageIds((prev) => new Set(prev).add(item.id));
                }}
                className="object-cover group-hover:scale-105 transition-transform duration-300"
                sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 16vw"
                loading="lazy"
              />
            )}

            {/* Overlay on hover: the page background fading in, so the kit's badge and button stay readable. */}
            <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/30 to-transparent opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-2.5">
              {/* Top right actions */}
              <div className="flex justify-end">
                {canDelete && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-xs"
                    aria-label={t("delete_photo")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRequest(item);
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>

              {/* Bottom bar with category and zoom icon */}
              <div className="flex items-center justify-between text-foreground">
                {item.category ? (
                  <Badge
                    variant="outline"
                    className="text-2xs truncate max-w-[80%]"
                  >
                    {categoryLabel(item.category)}
                  </Badge>
                ) : (
                  <div />
                )}
                <ZoomIn className="h-4 w-4 shrink-0" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
