"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { getReviewsPageAction } from "@/app/actions/reviews";
import type { LocationReviewsResult } from "@/app/data/reviews";
import { logWarn } from "@/lib/logger";
import {
  type Review,
  type Stats,
  type SortBy,
  type ReviewActionRow,
  normalizeReviewRow,
  isPlanErrorCode,
  usePlanErrorToast,
} from "../_types";

interface UseInfiniteReviewsResult {
  reviews: Review[];
  stats: Stats | null;
  isLoading: boolean;
  isFetching: boolean;
  hasMore: boolean;
  error: string | null;
  fetchNextPage: () => void;
  refresh: () => void;
  updateReviewLocal: (reviewId: string, replyText: string) => void;
  deleteReviewReplyLocal: (reviewId: string) => void;
  markReviewsPublishedLocal: (reviewIds: string[]) => void;
}

export function useInfiniteReviews(
  locationId: string,
  filter: "all" | "pending" | "replied" | "negative",
  searchQuery: string,
  sortBy: SortBy,
  initialData?: LocationReviewsResult | null,
): UseInfiniteReviewsResult {
  const [reviews, setReviews] = useState<Review[]>(
    () => initialData?.reviews ?? [],
  );
  const [stats, setStats] = useState<Stats | null>(() =>
    initialData !== null && initialData !== undefined
      ? {
          totalCount: initialData.totalCount,
          averageRating: initialData.averageRating,
          pendingCount: initialData.pendingCount,
          repliedCount: initialData.repliedCount,
        }
      : null,
  );
  const [isLoading, setIsLoading] = useState(
    initialData === null || initialData === undefined,
  );
  const [isFetching, setIsFetching] = useState(false);
  const [hasMore, setHasMore] = useState(initialData?.hasMore ?? true);
  const [page, setPage] = useState(initialData?.page ?? 1);
  const [error, setError] = useState<string | null>(null);

  const prevLocationRef = useRef<string | null>(
    initialData !== null && initialData !== undefined ? locationId : null,
  );
  const prevFilterRef = useRef(filter);
  const prevSearchRef = useRef(searchQuery);
  const prevSortRef = useRef(sortBy);
  const showPlanErrorToast = usePlanErrorToast();

  const fetchReviews = useCallback(
    async (pageNum: number, reset = false) => {
      if (!reset && isFetching) return;

      setIsFetching(true);
      setError(null);

      try {
        const result = await getReviewsPageAction({
          locationId,
          page: pageNum,
          pageSize: 20,
          filter: filter !== "all" ? filter : undefined,
          search:
            (searchQuery.trim() ?? "") !== "" ? searchQuery.trim() : undefined,
          sortBy,
        });

        if (!result.success || !result.data) {
          const errorMessage =
            (result.error ?? "") !== ""
              ? (result.error ?? "")
              : "Failed to fetch reviews";
          if (isPlanErrorCode(result.code)) {
            logWarn(
              "Plan limit reached - reviews page available in basic mode",
            );
            showPlanErrorToast(result);
            setError(null);
            setStats({
              totalCount: 0,
              averageRating: 0,
              pendingCount: 0,
              repliedCount: 0,
            });
            return;
          }

          throw new Error(errorMessage);
        }

        const data = result.data;

        if (pageNum === 1 || reset) {
          setStats({
            totalCount: data.totalCount,
            averageRating: data.averageRating,
            pendingCount: data.pendingCount,
            repliedCount: data.repliedCount,
          });
        }

        const normalizedReviews = (data.reviews as ReviewActionRow[]).map(
          normalizeReviewRow,
        );

        setReviews((prev) =>
          reset ? normalizedReviews : [...prev, ...normalizedReviews],
        );
        setHasMore(data.hasMore);
        setPage(pageNum);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
        if (page === 1) {
          setStats({
            totalCount: 0,
            averageRating: 0,
            pendingCount: 0,
            repliedCount: 0,
          });
        }
      } finally {
        setIsLoading(false);
        setIsFetching(false);
      }
    },
    [
      locationId,
      filter,
      searchQuery,
      sortBy,
      isFetching,
      page,
      showPlanErrorToast,
    ],
  );

  useEffect(() => {
    if (prevLocationRef.current === locationId) {
      return;
    }

    prevLocationRef.current = locationId;
    setIsLoading(true);
    setReviews([]);
    setPage(1);
    setHasMore(true);
    void fetchReviews(1, true);
  }, [fetchReviews, locationId]);

  useEffect(() => {
    if (
      prevFilterRef.current !== filter ||
      prevSearchRef.current !== searchQuery ||
      prevSortRef.current !== sortBy
    ) {
      prevFilterRef.current = filter;
      prevSearchRef.current = searchQuery;
      prevSortRef.current = sortBy;

      setIsLoading(true);
      setReviews([]);
      setPage(1);
      setHasMore(true);
      void fetchReviews(1, true);
    }
  }, [filter, searchQuery, sortBy, fetchReviews]);

  const fetchNextPage = useCallback(() => {
    if (!isFetching && hasMore) {
      void fetchReviews(page + 1);
    }
  }, [fetchReviews, isFetching, hasMore, page]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setReviews([]);
    setPage(1);
    setHasMore(true);
    void fetchReviews(1, true);
  }, [fetchReviews]);

  const updateReviewLocal = useCallback(
    (reviewId: string, replyText: string) => {
      setReviews((prev) =>
        prev.map((r) => {
          if (r.id !== reviewId) return r;
          return {
            ...r,
            isReplied: true,
            reply: replyText,
          };
        }),
      );
      setStats((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          pendingCount: Math.max(0, prev.pendingCount - 1),
          repliedCount: prev.repliedCount + 1,
        };
      });
    },
    [],
  );

  const deleteReviewReplyLocal = useCallback((reviewId: string) => {
    setReviews((prev) =>
      prev.map((r) => {
        if (r.id !== reviewId) return r;
        return {
          ...r,
          isReplied: false,
          reply: null,
        };
      }),
    );
    setStats((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        pendingCount: prev.pendingCount + 1,
        repliedCount: Math.max(0, prev.repliedCount - 1),
      };
    });
  }, []);

  const markReviewsPublishedLocal = useCallback((publishedIds: string[]) => {
    if (publishedIds.length === 0) return;
    const publishedSet = new Set(publishedIds);

    let newlyRepliedCount = 0;
    setReviews((prev) =>
      prev.map((r) => {
        if (!publishedSet.has(r.id)) return r;
        if (!r.isReplied) newlyRepliedCount++;
        return {
          ...r,
          isReplied: true,
        };
      }),
    );

    if (newlyRepliedCount > 0) {
      setStats((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          pendingCount: Math.max(0, prev.pendingCount - newlyRepliedCount),
          repliedCount: prev.repliedCount + newlyRepliedCount,
        };
      });
    }
  }, []);

  return {
    reviews,
    stats,
    isLoading,
    isFetching,
    hasMore,
    error,
    fetchNextPage,
    refresh,
    updateReviewLocal,
    deleteReviewReplyLocal,
    markReviewsPublishedLocal,
  };
}
