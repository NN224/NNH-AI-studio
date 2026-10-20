"use client";

import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import type { SelectedReview } from "@/lib/types/reviews";
import {
  type Review,
  type SortBy,
  hasDraftReply,
  canGenerateReplyDraft,
} from "../_types";

interface UseReviewSelectionOptions {
  reviews: Review[];
  filter: string;
  searchQuery: string;
  sortBy: SortBy;
}

interface UseReviewSelectionResult {
  selectionMode: boolean;
  setSelectionMode: React.Dispatch<React.SetStateAction<boolean>>;
  selectedReviews: SelectedReview[];
  selectedReviewIds: Set<string>;
  visibleUnrepliedCount: number;
  selectedDraftReviews: SelectedReview[];
  selectedUnrepliedReviews: SelectedReview[];
  toggleReviewSelection: (review: SelectedReview) => void;
  deselectReview: (reviewId: string) => void;
  clearSelectedReviews: () => void;
  selectAllVisibleUnreplied: () => void;
  selectAllWithDrafts: () => void;
  getReviewSelectionHandler: (review: Review) => (selected: boolean) => void;
}

export function useReviewSelection({
  reviews,
  filter,
  searchQuery,
  sortBy,
}: UseReviewSelectionOptions): UseReviewSelectionResult {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedReviews, setSelectedReviews] = useState<SelectedReview[]>([]);

  const prevFilter = useRef(filter);
  const prevSearch = useRef(searchQuery);
  const prevSort = useRef(sortBy);

  // Clear selection whenever filter, search, or sort changes
  useEffect(() => {
    if (
      prevFilter.current !== filter ||
      prevSearch.current !== searchQuery ||
      prevSort.current !== sortBy
    ) {
      prevFilter.current = filter;
      prevSearch.current = searchQuery;
      prevSort.current = sortBy;
      setSelectedReviews([]);
    }
  }, [filter, searchQuery, sortBy]);

  // Clear selection when exiting selection mode
  useEffect(() => {
    if (!selectionMode) {
      setSelectedReviews([]);
    }
  }, [selectionMode]);

  const selectedReviewIds = useMemo(
    () => new Set(selectedReviews.map((review) => review.id)),
    [selectedReviews],
  );

  const toggleReviewSelection = useCallback((review: SelectedReview): void => {
    setSelectedReviews((prev) => {
      const exists = prev.some((r) => r.id === review.id);
      if (exists) {
        return prev.filter((r) => r.id !== review.id);
      }
      return [...prev, review];
    });
  }, []);

  const clearSelectedReviews = useCallback((): void => {
    setSelectedReviews([]);
  }, []);

  const deselectReview = useCallback((reviewId: string): void => {
    setSelectedReviews((prev) => prev.filter((r) => r.id !== reviewId));
  }, []);

  const visibleUnrepliedReviews = useMemo(
    () => reviews.filter((r) => canGenerateReplyDraft(r)),
    [reviews],
  );

  const visibleUnrepliedCount = visibleUnrepliedReviews.length;

  const selectAllVisibleUnreplied = useCallback(() => {
    const unreplied: SelectedReview[] = visibleUnrepliedReviews.map((r) => ({
      id: r.id,
      reviewerName: r.reviewerName,
      starRating: r.starRating,
      comment: r.comment ?? null,
      isReplied: r.isReplied,
      hasDraft: hasDraftReply(r),
    }));
    setSelectedReviews(unreplied);
    if (!selectionMode) {
      setSelectionMode(true);
    }
  }, [visibleUnrepliedReviews, selectionMode]);

  const selectAllWithDrafts = useCallback(() => {
    const withDrafts: SelectedReview[] = reviews
      .filter((r) => hasDraftReply(r))
      .map((r) => ({
        id: r.id,
        reviewerName: r.reviewerName,
        starRating: r.starRating,
        comment: r.comment ?? null,
        isReplied: r.isReplied,
        hasDraft: true,
      }));
    setSelectedReviews(withDrafts);
    if (!selectionMode) {
      setSelectionMode(true);
    }
  }, [reviews, selectionMode]);

  const selectedDraftReviews = useMemo(() => {
    return selectedReviews.filter((r) => r.hasDraft && !r.isReplied);
  }, [selectedReviews]);

  const selectedUnrepliedReviews = useMemo(() => {
    return selectedReviews.filter((r) => !r.isReplied && !r.hasDraft);
  }, [selectedReviews]);

  // Handler cache per review ID
  const handlerCacheRef = useRef<Map<string, (selected: boolean) => void>>(
    new Map(),
  );

  useEffect(() => {
    const currentIds = new Set(reviews.map((r) => r.id));
    const cachedIds = new Set(handlerCacheRef.current.keys());
    for (const id of cachedIds) {
      if (!currentIds.has(id)) {
        handlerCacheRef.current.delete(id);
      }
    }
  }, [reviews]);

  const getReviewSelectionHandler = useCallback(
    (review: Review): ((selected: boolean) => void) => {
      const cached = handlerCacheRef.current.get(review.id);
      if (cached) return cached;

      const handler = (_selected: boolean): void => {
        const item: SelectedReview = {
          id: review.id,
          reviewerName: review.reviewerName,
          starRating: review.starRating,
          comment: review.comment,
          isReplied: review.isReplied,
          hasDraft: hasDraftReply(review),
        };
        toggleReviewSelection(item);
      };

      handlerCacheRef.current.set(review.id, handler);
      return handler;
    },
    [toggleReviewSelection],
  );

  return {
    selectionMode,
    setSelectionMode,
    selectedReviews,
    selectedReviewIds,
    visibleUnrepliedCount,
    selectedDraftReviews,
    selectedUnrepliedReviews,
    toggleReviewSelection,
    deselectReview,
    clearSelectedReviews,
    selectAllVisibleUnreplied,
    selectAllWithDrafts,
    getReviewSelectionHandler,
  };
}
