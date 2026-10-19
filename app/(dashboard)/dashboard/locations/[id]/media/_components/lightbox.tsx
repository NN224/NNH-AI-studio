"use client";

import { useEffect } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { X, ExternalLink, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { sanitizeUrl } from "@/lib/utils";
import { categoryLabelKey, type MediaRow } from "./types";

interface LightboxProps {
  item: MediaRow | null;
  onClose: () => void;
  onDeleteRequest?: (item: MediaRow) => void;
}

export function Lightbox({
  item,
  onClose,
  onDeleteRequest,
}: LightboxProps): React.JSX.Element | null {
  const t = useTranslations("media_tab");
  const categoryLabel = (category: string | null): string => {
    const key = categoryLabelKey(category);
    return key !== null ? t(key) : (category ?? "").replace(/_/g, " ");
  };

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [item, onClose]);

  if (!item) return null;

  const safeUrl = sanitizeUrl(item.googleUrl);
  const formattedDate = item.createdAt
    ? new Date(item.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      {/* Top action bar */}
      <div
        className="flex items-center justify-between z-10 w-full max-w-7xl mx-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          {item.category && (
            <Badge
              variant="secondary"
              className="bg-zinc-800/90 text-zinc-200 border-zinc-700 text-xs px-2.5 py-1"
            >
              {categoryLabel(item.category)}
            </Badge>
          )}
          {formattedDate && (
            <span className="text-xs text-zinc-400">{formattedDate}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center h-9 px-3 rounded-lg text-xs font-medium text-zinc-300 hover:text-white bg-zinc-900/80 hover:bg-zinc-800 transition-colors gap-1.5"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{t("view_original")}</span>
            </a>
          )}

          {onDeleteRequest && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onDeleteRequest(item)}
              className="h-9 px-3 border-red-900/40 bg-red-950/20 text-red-400 hover:bg-red-950/40 hover:text-red-300 gap-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t("delete_photo")}</span>
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-9 w-9 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-full"
            aria-label={t("close")}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Image container */}
      <div
        className="relative flex-1 w-full max-w-7xl mx-auto my-4 flex items-center justify-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {safeUrl && (
          <Image
            src={safeUrl}
            alt={item.description || "Google photo"}
            fill
            className="object-contain"
            sizes="(max-width: 1280px) 100vw, 1280px"
            priority
          />
        )}
      </div>

      {/* Bottom spacer for centering */}
      <div className="h-4" />
    </div>
  );
}
