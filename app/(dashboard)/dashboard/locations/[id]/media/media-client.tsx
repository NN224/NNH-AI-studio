"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertCircle,
  ImageIcon,
  Loader2,
  Filter,
  ImageOff,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { InfiniteList } from "@/components/ui/infinite-list";
import { cn } from "@/lib/utils";
import { getMediaAction } from "@/app/actions/media";

// ============================================================================
// Media Image with Error Handling
// ============================================================================

function MediaImage({
  src,
  alt,
  priority = false,
}: {
  src: string;
  alt: string;
  priority?: boolean;
}) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  if (hasError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-zinc-800">
        <ImageOff className="w-8 h-8 text-zinc-600" />
      </div>
    );
  }

  return (
    <>
      {isLoading && (
        <div className="absolute inset-0 bg-zinc-800 animate-pulse" />
      )}
      <Image
        src={src}
        alt={alt}
        fill
        className={cn(
          "object-cover transition-all duration-300 group-hover:scale-105",
          isLoading && "opacity-0",
        )}
        sizes="(max-width: 768px) 50vw, 33vw"
        priority={priority}
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setHasError(true);
          setIsLoading(false);
        }}
      />
    </>
  );
}

// ============================================================================
// Types
// ============================================================================

interface MediaItem {
  id: string;
  googleMediaId: string;
  googleUrl: string;
  supabaseUrl: string | null; // Cached URL (preferred)
  category: string | null;
  mediaFormat: string | null;
  description: string | null;
  createdAt: string;
}

interface _MediaResponse {
  mediaItems: MediaItem[];
  totalCount: number;
  filteredCount: number;
  categories: string[];
  logoUrl: string | null;
  coverUrl: string | null;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

interface MediaClientProps {
  location: {
    id: string;
    locationName: string;
    logoUrl: string | null;
    coverUrl: string | null;
  };
}

// ============================================================================
// Custom Hook for Infinite Media
// ============================================================================

function useInfiniteMedia(locationId: string, category: string) {
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  // Track category changes to reset
  const prevCategoryRef = useRef(category);

  const fetchMedia = useCallback(
    async (pageNum: number, reset = false) => {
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

        if (!result.success || !result.data) {
          throw new Error(result.error || "Failed to fetch media");
        }

        const data = result.data;

        // Update categories and count on first page
        if (pageNum === 1 || reset) {
          setCategories(data.categories);
          setTotalCount(data.totalCount);
        }

        // Append or reset media - serialize dates and include supabaseUrl
        const serializedItems = data.mediaItems.map((item) => ({
          ...item,
          supabaseUrl: item.supabaseUrl || null,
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

  // Initial load
  useEffect(() => {
    setIsLoading(true);
    setMediaItems([]);
    setPage(1);
    setHasMore(true);
    fetchMedia(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationId]); // Only depend on locationId for initial load

  // Handle category changes
  useEffect(() => {
    if (prevCategoryRef.current !== category) {
      prevCategoryRef.current = category;

      setIsLoading(true);
      setMediaItems([]);
      setPage(1);
      setHasMore(true);
      fetchMedia(1, true);
    }
  }, [category, fetchMedia]);

  const fetchNextPage = useCallback(() => {
    if (!isFetching && hasMore) {
      fetchMedia(page + 1);
    }
  }, [fetchMedia, isFetching, hasMore, page]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setMediaItems([]);
    setPage(1);
    setHasMore(true);
    fetchMedia(1, true);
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

export function MediaClient({ location }: MediaClientProps) {
  const t = useTranslations("media");
  const [selectedCategory, setSelectedCategory] = useState("all");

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

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>{t("error")}</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (isLoading && mediaItems.length === 0) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton
              key={i}
              className="aspect-square w-full rounded-xl bg-zinc-800"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Category Filters */}
      {categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-zinc-500" />
          <Button
            variant={selectedCategory === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory("all")}
            className={cn(
              selectedCategory === "all"
                ? "bg-primary text-black"
                : "border-white/10 text-zinc-400 hover:text-white",
            )}
          >
            {t("all")} ({totalCount})
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                selectedCategory === cat
                  ? "bg-primary text-black"
                  : "border-white/10 text-zinc-400 hover:text-white",
              )}
            >
              {cat.replace(/_/g, " ")}
            </Button>
          ))}
        </div>
      )}

      {/* Gallery Grid with Infinite Scroll */}
      {mediaItems.length > 0 ? (
        <InfiniteList
          hasMore={hasMore}
          isFetching={isFetching}
          fetchNextPage={fetchNextPage}
          loadingIndicator={
            <div className="flex items-center justify-center gap-2 py-4 text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">{t("loading_more_photos")}</span>
            </div>
          }
          endMessage={
            mediaItems.length > 20 ? (
              <span>{t("seen_all_photos", { count: totalCount })}</span>
            ) : undefined
          }
        >
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {mediaItems
              .filter((item) => item.supabaseUrl || item.googleUrl)
              .map((item, index) => {
                // Prefer Supabase URL (cached, no rate limiting) over Google CDN
                const imageUrl = item.supabaseUrl || item.googleUrl;
                return (
                  <div
                    key={`${item.id}-${index}`}
                    className={cn(
                      "group relative aspect-square overflow-hidden rounded-xl",
                      "bg-zinc-800 border border-white/10",
                      "hover:border-primary/50 transition-all duration-300",
                    )}
                  >
                    <MediaImage
                      src={imageUrl}
                      alt={item.description || "Gallery Image"}
                      priority={index < 8}
                    />

                    {/* Category Badge */}
                    {item.category && (
                      <div className="absolute top-2 left-2 px-2 py-1 rounded-md bg-black/60 backdrop-blur-sm">
                        <span className="text-[10px] font-medium text-white uppercase tracking-wider">
                          {item.category.replace(/_/g, " ")}
                        </span>
                      </div>
                    )}

                    {/* Hover Overlay */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-300" />
                  </div>
                );
              })}
          </div>
        </InfiniteList>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 rounded-full bg-zinc-800 p-4">
            <ImageIcon className="h-8 w-8 text-zinc-500" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">
            {t("no_photos_yet")}
          </h3>
          <p className="text-sm text-zinc-400 max-w-md">
            {selectedCategory !== "all"
              ? t("no_category_photos", {
                  category: selectedCategory.replace(/_/g, " ").toLowerCase(),
                })
              : t("upload_photos_hint")}
          </p>
        </div>
      )}
    </div>
  );
}
