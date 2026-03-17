"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertCircle,
  ImageIcon,
  Loader2,
  Filter,
  ImageOff,
  X,
  Download,
  ExternalLink,
  ZoomIn,
  Calendar,
  Tag,
  MoreVertical,
  Play,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn, formatLocaleDate, sanitizeUrl } from "@/lib/utils";
import { getMediaAction } from "@/app/actions/media";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// ============================================================================
// Lightbox Component
// ============================================================================

interface LightboxProps {
  src: string;
  alt: string;
  category: string | null;
  description: string | null;
  createdAt: string;
  onClose: () => void;
}

function Lightbox({
  src,
  alt,
  category,
  description,
  createdAt,
  onClose,
}: LightboxProps): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("media");
  const safeSrc = sanitizeUrl(src);
  const hasDescription = description !== null && description !== "";
  const hasCategory = category !== null && category !== "";

  useEffect((): (() => void) => {
    const handleEscape = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "auto";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2 rounded-full bg-zinc-900/80 hover:bg-zinc-800 transition-colors"
      >
        <X className="w-6 h-6 text-white" />
      </button>

      <div
        className="relative max-w-7xl max-h-[90vh] w-full h-full flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image */}
        <div className="relative flex-1 flex items-center justify-center">
          {safeSrc !== null && (
            <Image
              src={safeSrc}
              alt={alt}
              fill
              className="object-contain"
              sizes="90vw"
              unoptimized
            />
          )}
        </div>

        {/* Info Bar */}
        <div className="bg-zinc-900/95 backdrop-blur-xl border-t border-white/10 p-4 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              {hasDescription && (
                <p className="text-white font-medium mb-1 truncate">
                  {description}
                </p>
              )}
              <div className="flex items-center gap-4 text-sm text-zinc-400">
                {hasCategory && (
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" />
                    {category?.replace(/_/g, " ")}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatLocaleDate(createdAt, locale, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  safeSrc !== null && window.open(safeSrc, "_blank")
                }
                disabled={safeSrc === null}
                className="border-white/10"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                {t("open_original")}
              </Button>
              {safeSrc !== null ? (
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="border-white/10"
                >
                  <a href={safeSrc} download>
                    <Download className="w-4 h-4 mr-2" />
                    {t("download")}
                  </a>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled
                  className="border-white/10"
                >
                  <Download className="w-4 h-4 mr-2" />
                  {t("download")}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Media Card Component
// ============================================================================

interface MediaCardProps {
  item: MediaItem;
  priority?: boolean;
  onClick: () => void;
}

function MediaCard({
  item,
  priority = false,
  onClick,
}: MediaCardProps): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("media");
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const imageUrl = sanitizeUrl(item.supabaseUrl ?? item.googleUrl) ?? "";
  const hasImageUrl = imageUrl !== "";
  const hasCategory = item.category !== null && item.category !== "";
  const isVideo = item.mediaFormat === "VIDEO";
  const displayDescription =
    item.description !== null && item.description !== ""
      ? item.description
      : formatLocaleDate(item.createdAt, locale, {
          month: "short",
          day: "numeric",
          year: "numeric",
        });

  return (
    <div
      className={cn(
        "group relative aspect-square overflow-hidden rounded-xl cursor-pointer",
        "bg-zinc-900/50 border border-orange-500",
        "hover:border-primary/50 hover:shadow-[0_0_20px_rgba(255,107,0,0.15)]",
        "transition-all duration-300",
      )}
      onClick={onClick}
    >
      {/* Image */}
      {!hasError && hasImageUrl ? (
        <>
          {isLoading && (
            <div className="absolute inset-0 bg-zinc-800 animate-pulse" />
          )}
          <Image
            src={imageUrl}
            alt={item.description ?? "Gallery Image"}
            fill
            className={cn(
              "object-cover transition-all duration-500",
              "group-hover:scale-110",
              isLoading && "opacity-0",
            )}
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority={priority}
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setHasError(true);
              setIsLoading(false);
            }}
            unoptimized
          />
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <ImageOff className="w-12 h-12 text-zinc-700" />
        </div>
      )}

      {/* Category Badge */}
      {hasCategory && (
        <div className="absolute top-3 left-3 z-10">
          <div className="px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-orange-500">
            <span className="text-[10px] font-semibold text-white uppercase tracking-wider">
              {item.category?.replace(/_/g, " ")}
            </span>
          </div>
        </div>
      )}

      {/* Video Badge */}
      {isVideo && (
        <div className="absolute top-3 right-3 z-10">
          <div className="px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-orange-500 flex items-center gap-1.5">
            <Play className="w-3 h-3 text-white fill-white" />
            <span className="text-[10px] font-semibold text-white uppercase tracking-wider">
              VIDEO
            </span>
          </div>
        </div>
      )}

      {/* Hover Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

      {/* Hover Actions */}
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <div className="bg-black/60 backdrop-blur-sm rounded-full p-3">
          {isVideo ? (
            <Play className="w-6 h-6 text-white fill-white" />
          ) : (
            <ZoomIn className="w-6 h-6 text-white" />
          )}
        </div>
      </div>

      {/* Bottom Info (Hover Only) */}
      <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
        <div className="flex items-center justify-between">
          <p className="text-xs text-white font-medium line-clamp-1 flex-1">
            {displayDescription}
          </p>
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <button className="p-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 transition-colors">
                <MoreVertical className="w-4 h-4 text-white" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="bg-zinc-900 border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              <DropdownMenuItem asChild>
                <a href={imageUrl} download>
                  <Download className="w-4 h-4 mr-2" />
                  {t("download")}
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={imageUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-4 h-4 mr-2" />
                  {t("open_original")}
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Types
// ============================================================================

interface MediaItem {
  id: string;
  googleMediaId: string;
  googleUrl: string;
  supabaseUrl: string | null;
  category: string | null;
  mediaFormat: string | null;
  description: string | null;
  createdAt: string;
}

function hasMediaUrl(item: MediaItem): boolean {
  const hasSupabaseUrl = item.supabaseUrl !== null && item.supabaseUrl !== "";
  return hasSupabaseUrl || item.googleUrl !== "";
}

interface MediaClientProps {
  location: {
    id: string;
    locationName: string;
    logoUrl: string | null;
    coverUrl: string | null;
  };
}

interface UseInfiniteMediaResult {
  mediaItems: MediaItem[];
  categories: string[];
  totalCount: number;
  isLoading: boolean;
  isFetching: boolean;
  hasMore: boolean;
  error: string | null;
  fetchNextPage: () => void;
  refresh: () => void;
}

// ============================================================================
// Custom Hook for Infinite Media
// ============================================================================

function useInfiniteMedia(
  locationId: string,
  category: string,
): UseInfiniteMediaResult {
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const prevLocationRef = useRef<string | null>(null);
  const prevCategoryRef = useRef(category);

  const fetchMedia = useCallback(
    async (pageNum: number, reset = false): Promise<void> => {
      if (!reset && isFetching) return;

      setIsFetching(true);
      setError(null);

      try {
        const result = await getMediaAction({
          locationId,
          page: pageNum,
          pageSize: 20,
          category: category !== "all" ? category : undefined,
        });

        if (
          !result.success ||
          result.data === null ||
          result.data === undefined
        ) {
          throw new Error(result.error ?? "Failed to fetch media");
        }

        const data = result.data;

        if (pageNum === 1 || reset) {
          setCategories(data.categories);
          setTotalCount(data.totalCount);
        }

        const serializedItems = data.mediaItems.map((item) => ({
          ...item,
          supabaseUrl: item.supabaseUrl ?? null,
          createdAt:
            item.createdAt instanceof Date
              ? item.createdAt.toISOString()
              : item.createdAt,
        }));

        setMediaItems((prev) =>
          reset ? serializedItems : [...prev, ...serializedItems],
        );
        setHasMore(data.hasMore);
        setPage(pageNum);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setIsLoading(false);
        setIsFetching(false);
      }
    },
    [locationId, category, isFetching],
  );

  useEffect((): void => {
    if (prevLocationRef.current === locationId) {
      return;
    }

    prevLocationRef.current = locationId;
    setIsLoading(true);
    setMediaItems([]);
    setPage(1);
    setHasMore(true);
    void fetchMedia(1, true);
  }, [fetchMedia, locationId]);

  useEffect((): void => {
    if (prevCategoryRef.current !== category) {
      prevCategoryRef.current = category;
      setIsLoading(true);
      setMediaItems([]);
      setPage(1);
      setHasMore(true);
      void fetchMedia(1, true);
    }
  }, [category, fetchMedia]);

  const fetchNextPage = useCallback((): void => {
    if (!isFetching && hasMore) {
      void fetchMedia(page + 1);
    }
  }, [fetchMedia, isFetching, hasMore, page]);

  const refresh = useCallback((): void => {
    setIsLoading(true);
    setMediaItems([]);
    setPage(1);
    setHasMore(true);
    void fetchMedia(1, true);
  }, [fetchMedia]);

  return {
    mediaItems,
    categories,
    totalCount,
    isLoading,
    isFetching,
    hasMore,
    error,
    fetchNextPage,
    refresh,
  };
}

// ============================================================================
// Main Component
// ============================================================================

export function MediaClient({ location }: MediaClientProps): React.JSX.Element {
  const t = useTranslations("media");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedMediaType, setSelectedMediaType] = useState<
    "all" | "PHOTO" | "VIDEO"
  >("all");
  const [lightboxItem, setLightboxItem] = useState<MediaItem | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const {
    mediaItems,
    categories,
    totalCount,
    isLoading,
    isFetching,
    hasMore,
    error,
    fetchNextPage,
  } = useInfiniteMedia(location.id, selectedCategory);

  // Filter media items by type (client-side)
  const filteredMediaItems =
    selectedMediaType === "all"
      ? mediaItems
      : mediaItems.filter((item) => item.mediaFormat === selectedMediaType);

  // Setup infinite scroll observer
  useEffect((): (() => void) => {
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries): void => {
        if (entries[0].isIntersecting && hasMore && !isFetching) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [hasMore, isFetching, fetchNextPage]);

  if (error !== null && error !== "") {
    return (
      <Alert variant="destructive" className="border-red-500/50 bg-red-950/20">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>{t("error")}</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Stats Bar */}
        <div className="flex flex-col gap-4 p-4 bg-zinc-900/30 border border-white/5 rounded-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div>
                <p className="text-2xl font-bold text-white">{totalCount}</p>
                <p className="text-xs text-zinc-500">{t("total_photos")}</p>
              </div>
              <div className="h-10 w-px bg-white/10" />
              <div>
                <p className="text-2xl font-bold text-white">
                  {categories.length}
                </p>
                <p className="text-xs text-zinc-500">{t("categories")}</p>
              </div>
            </div>

            {/* Media Type Filter */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 text-xs text-zinc-500 mr-2">
                <ImageIcon className="h-4 w-4" />
                <span className="font-medium">{t("type")}</span>
              </div>
              <Button
                variant={selectedMediaType === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedMediaType("all")}
                className={cn(
                  "h-9 px-4",
                  selectedMediaType === "all"
                    ? "bg-primary text-black hover:bg-primary/90 shadow-[0_0_15px_rgba(249,115,22,0.3)]"
                    : "border-white/10 text-zinc-400 hover:text-white hover:border-primary/30",
                )}
              >
                {t("all")}
              </Button>
              <Button
                variant={selectedMediaType === "PHOTO" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedMediaType("PHOTO")}
                className={cn(
                  "h-9 px-4",
                  selectedMediaType === "PHOTO"
                    ? "bg-primary text-black hover:bg-primary/90 shadow-[0_0_15px_rgba(249,115,22,0.3)]"
                    : "border-white/10 text-zinc-400 hover:text-white hover:border-primary/30",
                )}
              >
                📷 {t("photos")}
              </Button>
              <Button
                variant={selectedMediaType === "VIDEO" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedMediaType("VIDEO")}
                className={cn(
                  "h-9 px-4",
                  selectedMediaType === "VIDEO"
                    ? "bg-primary text-black hover:bg-primary/90 shadow-[0_0_15px_rgba(249,115,22,0.3)]"
                    : "border-white/10 text-zinc-400 hover:text-white hover:border-primary/30",
                )}
              >
                🎥 {t("videos")}
              </Button>
            </div>
          </div>

          {/* Category Filters */}
          {categories.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-white/5">
              <div className="flex items-center gap-2 text-xs text-zinc-500 mr-2">
                <Filter className="h-4 w-4" />
                <span className="font-medium">{t("filter_by_category")}</span>
              </div>
              <Button
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("all")}
                className={cn(
                  "h-9 px-4",
                  selectedCategory === "all"
                    ? "bg-primary text-black hover:bg-primary/90 shadow-[0_0_15px_rgba(249,115,22,0.3)]"
                    : "border-white/10 text-zinc-400 hover:text-white hover:border-primary/30",
                )}
              >
                {t("all")}
              </Button>
              {categories.map((cat) => (
                <Button
                  key={cat}
                  variant={selectedCategory === cat ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "h-9 px-4",
                    selectedCategory === cat
                      ? "bg-primary text-black hover:bg-primary/90 shadow-[0_0_15px_rgba(249,115,22,0.3)]"
                      : "border-white/10 text-zinc-400 hover:text-white hover:border-primary/30",
                  )}
                >
                  {cat.replace(/_/g, " ")}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Loading State */}
        {isLoading && mediaItems.length === 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
              <Skeleton
                key={i}
                className="aspect-square w-full rounded-xl bg-zinc-800"
              />
            ))}
          </div>
        ) : filteredMediaItems.length > 0 ? (
          <>
            {/* Photo Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {filteredMediaItems.filter(hasMediaUrl).map((item, index) => (
                <MediaCard
                  key={`${item.id}-${index}`}
                  item={item}
                  priority={index < 10}
                  onClick={() => setLightboxItem(item)}
                />
              ))}
            </div>

            {/* Load More Trigger */}
            <div ref={loadMoreRef} className="py-8">
              {isFetching && (
                <div className="flex items-center justify-center gap-2 text-zinc-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm">{t("loading_more_photos")}</span>
                </div>
              )}
              {!hasMore && filteredMediaItems.length > 20 && (
                <p className="text-center text-sm text-zinc-500">
                  {t("seen_all_photos", { count: filteredMediaItems.length })}
                </p>
              )}
            </div>
          </>
        ) : (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-6 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-900 p-6 border border-white/5">
              <ImageIcon className="h-12 w-12 text-zinc-600" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">
              {t("no_photos_yet")}
            </h3>
            <p className="text-sm text-zinc-400 max-w-md mb-6">
              {selectedCategory !== "all"
                ? t("no_category_photos", {
                    category: selectedCategory.replace(/_/g, " ").toLowerCase(),
                  })
                : t("upload_photos_hint")}
            </p>
            {selectedCategory !== "all" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedCategory("all")}
                className="border-white/10"
              >
                {t("view_all_photos")}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightboxItem !== null && (
        <Lightbox
          src={lightboxItem.supabaseUrl ?? lightboxItem.googleUrl}
          alt={lightboxItem.description ?? "Gallery Image"}
          category={lightboxItem.category}
          description={lightboxItem.description}
          createdAt={lightboxItem.createdAt}
          onClose={() => setLightboxItem(null)}
        />
      )}
    </>
  );
}
