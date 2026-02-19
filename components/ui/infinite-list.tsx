"use client";

import * as React from "react";
import { useEffect, useRef, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

interface InfiniteListProps {
  /** Whether there are more items to load */
  hasMore: boolean;
  /** Whether data is currently being fetched */
  isFetching: boolean;
  /** Function to fetch the next page */
  fetchNextPage: () => void;
  /** The list items to render */
  children: ReactNode;
  /** Optional className for the container */
  className?: string;
  /** Threshold in pixels before the end to trigger loading (default: 200) */
  threshold?: number;
  /** Custom loading indicator */
  loadingIndicator?: ReactNode;
  /** Custom end of list message */
  endMessage?: ReactNode;
}

/**
 * InfiniteList component that automatically loads more items when scrolling near the end.
 * Uses Intersection Observer API for efficient scroll detection.
 */
export function InfiniteList({
  hasMore,
  isFetching,
  fetchNextPage,
  children,
  className,
  threshold = 200,
  loadingIndicator,
  endMessage,
}: InfiniteListProps): React.ReactElement {
  const t = useTranslations("common");
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && hasMore && !isFetching) {
          fetchNextPage();
        }
      },
      {
        rootMargin: `${threshold}px`,
        threshold: 0,
      },
    );

    const currentRef = loadMoreRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return (): void => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [hasMore, isFetching, fetchNextPage, threshold]);

  return (
    <div className={cn("space-y-4", className)}>
      {children}

      {/* Invisible trigger element for intersection observer */}
      <div ref={loadMoreRef} className="h-1" />

      {/* Loading indicator */}
      {isFetching && (
        <div className="flex justify-center py-4">
          {loadingIndicator !== undefined && loadingIndicator !== null ? (
            loadingIndicator
          ) : (
            <div className="flex items-center gap-2 text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">{t("loading_more")}</span>
            </div>
          )}
        </div>
      )}

      {/* End of list message */}
      {!hasMore &&
        !isFetching &&
        endMessage !== undefined &&
        endMessage !== null && (
          <div className="flex justify-center py-4 text-zinc-500 text-sm">
            {endMessage}
          </div>
        )}
    </div>
  );
}
