"use client";

import { useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import { X, ExternalLink, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { sanitizeUrl, cn } from "@/lib/utils";
import { categoryLabelKey, type MediaRow } from "./types";
import { isProxiedImageHost } from "@/lib/images/proxied-image-host";

interface LightboxProps {
  items: MediaRow[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
  onDeleteRequest?: (item: MediaRow) => void;
  canDelete?: boolean;
}

export function Lightbox({
  items,
  activeIndex,
  onClose,
  onNavigate,
  onDeleteRequest,
  canDelete = true,
}: LightboxProps): React.JSX.Element | null {
  const t = useTranslations("media_tab");
  const locale = useLocale();
  const isRtl = locale === "ar";

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const isOpen =
    activeIndex !== null &&
    activeIndex >= 0 &&
    activeIndex < items.length &&
    items.length > 0;

  const item = isOpen ? items[activeIndex] : null;
  const hasPrev = isOpen && activeIndex > 0;
  const hasNext = isOpen && activeIndex < items.length - 1;

  const handlePrev = useCallback((): void => {
    if (activeIndex !== null && activeIndex > 0) {
      onNavigate(activeIndex - 1);
    }
  }, [activeIndex, onNavigate]);

  const handleNext = useCallback((): void => {
    if (activeIndex !== null && activeIndex < items.length - 1) {
      onNavigate(activeIndex + 1);
    }
  }, [activeIndex, items.length, onNavigate]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        if (isRtl) {
          handleNext();
        } else {
          handlePrev();
        }
      } else if (e.key === "ArrowRight") {
        if (isRtl) {
          handlePrev();
        } else {
          handleNext();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, isRtl, handlePrev, handleNext, onClose]);

  const handleTouchStart = (e: React.TouchEvent): void => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent): void => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) {
      return;
    }
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;

    // Trigger swipe if horizontal movement is prominent and exceeds threshold
    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
      if (deltaX < 0) {
        // Swiped left
        if (isRtl) {
          handlePrev();
        } else {
          handleNext();
        }
      } else {
        // Swiped right
        if (isRtl) {
          handleNext();
        } else {
          handlePrev();
        }
      }
    }

    touchStartXRef.current = null;
    touchStartYRef.current = null;
  };

  if (!isOpen || !item) return null;

  const categoryLabel = (category: string | null): string => {
    const key = categoryLabelKey(category);
    return key !== null ? t(key) : (category ?? "").replace(/_/g, " ");
  };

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
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-3 sm:p-6 select-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      {/* Top action bar */}
      <div
        className="flex items-center justify-between z-10 w-full max-w-7xl mx-auto gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left / Start info & counter */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {item.category && (
            <Badge
              variant="secondary"
              className="bg-zinc-800/90 text-zinc-200 border-zinc-700 text-xs px-2.5 py-1 truncate"
            >
              {categoryLabel(item.category)}
            </Badge>
          )}
          {formattedDate && (
            <span className="hidden sm:inline text-xs text-zinc-400">
              {formattedDate}
            </span>
          )}
          <span className="text-xs text-zinc-400 font-medium px-2 py-0.5 rounded-full bg-zinc-900/80 border border-zinc-800">
            {t("photo_counter", {
              current: activeIndex + 1,
              total: items.length,
            })}
          </span>
        </div>

        {/* Right / End actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg text-xs font-medium text-zinc-300 hover:text-white bg-zinc-900/80 hover:bg-zinc-800 transition-colors gap-1.5"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("view_original")}</span>
            </a>
          )}

          {canDelete && onDeleteRequest && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onDeleteRequest(item)}
              className="h-8 sm:h-9 px-2.5 sm:px-3 border-red-900/40 bg-red-950/20 text-red-400 hover:bg-red-950/40 hover:text-red-300 gap-1.5"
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
            className="h-8 w-8 sm:h-9 sm:w-9 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-full"
            aria-label={t("close")}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Image container & Prev / Next buttons */}
      <div
        className="relative flex-1 w-full max-w-7xl mx-auto my-2 sm:my-4 flex items-center justify-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Previous button */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handlePrev}
          disabled={!hasPrev}
          aria-label={t("previous_photo")}
          className={cn(
            "absolute start-2 sm:start-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-black/50 hover:bg-black/80 text-white border border-zinc-700/50 backdrop-blur-sm transition-opacity",
            !hasPrev && "opacity-0 pointer-events-none",
          )}
        >
          <ChevronLeft className="h-6 w-6 rtl:rotate-180" />
        </Button>

        {/* Main image */}
        {safeUrl && (
          <div className="relative w-full h-full">
            <Image
              src={safeUrl}
              alt={item.description || t("google_photo_alt")}
              fill
              unoptimized={!isProxiedImageHost(safeUrl)}
              className="object-contain"
              sizes="(max-width: 1280px) 100vw, 1280px"
              priority
            />
          </div>
        )}

        {/* Next button */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleNext}
          disabled={!hasNext}
          aria-label={t("next_photo")}
          className={cn(
            "absolute end-2 sm:end-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-black/50 hover:bg-black/80 text-white border border-zinc-700/50 backdrop-blur-sm transition-opacity",
            !hasNext && "opacity-0 pointer-events-none",
          )}
        >
          <ChevronRight className="h-6 w-6 rtl:rotate-180" />
        </Button>
      </div>

      {/* Bottom spacer / info */}
      <div className="h-3 sm:h-4 text-center">
        {item.description && (
          <p className="text-xs text-zinc-400 truncate max-w-lg mx-auto">
            {item.description}
          </p>
        )}
      </div>
    </div>
  );
}
