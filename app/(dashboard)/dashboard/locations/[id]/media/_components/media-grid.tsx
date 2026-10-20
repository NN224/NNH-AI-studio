"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ZoomIn, Trash2, ImageOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
            className="group relative aspect-square rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800/80 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-black transition-all hover:border-zinc-700"
          >
            {/* Image or fallback tile */}
            {hasFailed ? (
              <div className="flex flex-col items-center justify-center h-full w-full bg-zinc-900/90 text-zinc-500 p-3 text-center">
                <ImageOff className="h-7 w-7 mb-1.5 text-zinc-600" />
                <span className="text-[11px] text-zinc-400 font-medium">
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

            {/* Gradient overlay on hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-2.5">
              {/* Top right actions */}
              <div className="flex justify-end">
                {canDelete && (
                  <button
                    type="button"
                    aria-label={t("delete_photo")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRequest(item);
                    }}
                    className="p-1.5 rounded-lg bg-black/60 hover:bg-red-600 text-zinc-300 hover:text-white transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Bottom bar with category and zoom icon */}
              <div className="flex items-center justify-between text-white">
                {item.category ? (
                  <Badge
                    variant="secondary"
                    className="bg-black/60 text-zinc-200 border-none text-[10px] px-2 py-0.5 truncate max-w-[80%]"
                  >
                    {categoryLabel(item.category)}
                  </Badge>
                ) : (
                  <div />
                )}
                <ZoomIn className="h-4 w-4 text-zinc-300 shrink-0" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
