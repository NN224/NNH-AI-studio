"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/use-search-keywords.ts
// Hook encapsulating keyword data fetching, preferences, filtering, and pagination

import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import {
  getSearchKeywordsAction,
  type SearchKeywordsActionResult,
} from "@/app/actions/insights";
import { logError } from "@/lib/logger";
import {
  resolveEffectiveRelevance,
  type RelevanceTag,
} from "@/lib/insights/keyword-relevance";
import type {
  TagFilter,
  KeywordPreferences,
  RelevanceCounts,
  KeywordItem,
} from "./types";
import {
  getKeywordPreferencesAction,
  saveKeywordPreferencesAction,
} from "@/app/actions/keyword-preferences";
import {
  loadKeywordPreferences,
  saveKeywordPreferences,
  keywordKey,
  isEmptyPreferences,
  toStoredPreferences,
  fromStoredPreferences,
} from "./keyword-storage";

const ITEMS_PER_PAGE = 10;

interface UseSearchKeywordsParams {
  locationId: string;
  locationName?: string;
  categories?: string[];
  /** The address's locality and area; never part of the venue's own name. */
  places?: string[];
  failedLoadMsg: string;
  t: (key: string) => string;
}

export function useSearchKeywords({
  locationId,
  locationName,
  categories,
  places,
  failedLoadMsg,
  t,
}: UseSearchKeywordsParams) {
  const [data, setData] = useState<SearchKeywordsActionResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState<{
    year: number;
    month: number;
  } | null>(null);

  const [preferences, setPreferences] = useState<KeywordPreferences>(() =>
    loadKeywordPreferences(locationId),
  );
  const [tagFilter, setTagFilter] = useState<TagFilter>("all");
  const [showHidden, setShowHidden] = useState(false);
  const [hideDialogOpen, setHideDialogOpen] = useState(false);
  const [keywordToHide, setKeywordToHide] = useState<{
    id: string;
    keyword: string;
  } | null>(null);

  const hasData = data !== null && data !== undefined;
  const hasError = error !== null && error !== undefined && error !== "";
  const allKeywords = useMemo(
    () => (data?.keywords ?? []) as KeywordItem[],
    [data],
  );
  const hasBelowThreshold = useMemo(
    () => allKeywords.some((k) => k.isBelowThreshold),
    [allKeywords],
  );

  // Local copy paints first; the database copy wins. Choices made before
  // preferences were stored in the database are uploaded once.
  useEffect(() => {
    let active = true;
    const local = loadKeywordPreferences(locationId);
    setPreferences(local);
    void getKeywordPreferencesAction({ locationId }).then((result) => {
      if (!active || !result.success) return;
      if (result.data) {
        const remote = fromStoredPreferences(result.data);
        setPreferences(remote);
        saveKeywordPreferences(locationId, remote);
      } else if (!isEmptyPreferences(local)) {
        void saveKeywordPreferencesAction({
          locationId,
          ...toStoredPreferences(local),
        });
      }
    });
    return () => {
      active = false;
    };
  }, [locationId]);

  const persistPreferences = useCallback(
    (next: KeywordPreferences) => {
      setPreferences(next);
      saveKeywordPreferences(locationId, next);
      void saveKeywordPreferencesAction({
        locationId,
        ...toStoredPreferences(next),
      }).then((result) => {
        if (!result.success) {
          logError(
            "[SearchKeywords] Failed to save preferences:",
            result.error,
          );
          toast.error(t("keyword_preferences_save_failed"));
        }
      });
    },
    [locationId, t],
  );

  const handleHideKeyword = useCallback(
    (keywordId: string) => {
      const kw = allKeywords.find((k) => k.id === keywordId);
      if (kw !== undefined) {
        setKeywordToHide({ id: keywordId, keyword: kw.keyword });
        setHideDialogOpen(true);
      }
    },
    [allKeywords],
  );

  const confirmHideKeyword = useCallback(() => {
    if (keywordToHide === null) return;
    const newPrefs: KeywordPreferences = {
      hiddenKeywords: new Set(preferences.hiddenKeywords).add(
        keywordKey(keywordToHide.keyword),
      ),
      tagOverrides: preferences.tagOverrides,
    };
    persistPreferences(newPrefs);
    toast.success(t("keyword_hidden"));
    setHideDialogOpen(false);
    setKeywordToHide(null);
  }, [keywordToHide, preferences, persistPreferences, t]);

  const handleUnhideKeyword = useCallback(
    (keywordId: string) => {
      const kw = allKeywords.find((k) => k.id === keywordId);
      if (kw === undefined) return;
      const newHidden = new Set(preferences.hiddenKeywords);
      newHidden.delete(keywordKey(kw.keyword));
      const newPrefs: KeywordPreferences = {
        hiddenKeywords: newHidden,
        tagOverrides: preferences.tagOverrides,
      };
      persistPreferences(newPrefs);
      toast.success(t("keyword_unhidden"));
    },
    [preferences, allKeywords, persistPreferences, t],
  );

  const handleTagChange = useCallback(
    (keywordId: string, tag: RelevanceTag) => {
      const kw = allKeywords.find((k) => k.id === keywordId);
      if (kw === undefined) return;
      const newOverrides = new Map(preferences.tagOverrides);
      newOverrides.set(keywordKey(kw.keyword), tag);
      const newPrefs: KeywordPreferences = {
        hiddenKeywords: preferences.hiddenKeywords,
        tagOverrides: newOverrides,
      };
      persistPreferences(newPrefs);
      toast.success(t("keyword_tag_updated"));
    },
    [preferences, allKeywords, persistPreferences, t],
  );

  const handleClearHidden = useCallback(() => {
    const newPrefs: KeywordPreferences = {
      hiddenKeywords: new Set(),
      tagOverrides: preferences.tagOverrides,
    };
    persistPreferences(newPrefs);
    toast.success(t("hidden_keywords_cleared"));
    setShowHidden(false);
  }, [preferences, persistPreferences, t]);

  useEffect((): (() => void) => {
    let mounted = true;
    let fetchId = Date.now();
    const currentFetchId = fetchId;

    async function fetchKeywords(): Promise<void> {
      setIsLoading(true);
      setError(null);

      try {
        const result = await getSearchKeywordsAction({
          locationId,
          year: selectedMonth?.year,
          month: selectedMonth?.month,
        });

        if (!mounted || fetchId !== currentFetchId) return;

        if (
          result.success &&
          result.data !== null &&
          result.data !== undefined
        ) {
          setData(result.data);
          setCurrentPage(0);
        } else {
          setError(result.error ?? failedLoadMsg);
        }
      } catch (err) {
        if (!mounted || fetchId !== currentFetchId) return;
        logError("[SearchKeywords] Error:", err);
        setError(err instanceof Error ? err.message : failedLoadMsg);
      } finally {
        if (mounted && fetchId === currentFetchId) {
          setIsLoading(false);
        }
      }
    }

    void fetchKeywords();

    return () => {
      mounted = false;
      fetchId = 0;
    };
  }, [locationId, selectedMonth, failedLoadMsg]);

  const getEffectiveTag = useCallback(
    (kw: KeywordItem): RelevanceTag | undefined =>
      resolveEffectiveRelevance(
        keywordKey(kw.keyword),
        kw.keyword,
        kw.relevance,
        preferences.tagOverrides,
        locationName,
        categories,
        places,
      ),
    [preferences.tagOverrides, locationName, categories, places],
  );

  const filteredKeywords = useMemo(() => {
    if (!hasData) return [];
    return allKeywords.filter((kw) => {
      const isHidden = preferences.hiddenKeywords.has(keywordKey(kw.keyword));
      if (showHidden) return isHidden;
      if (isHidden) return false;
      if (tagFilter !== "all" && tagFilter !== "hidden") {
        return getEffectiveTag(kw) === tagFilter;
      }
      return true;
    });
  }, [
    hasData,
    allKeywords,
    preferences.hiddenKeywords,
    showHidden,
    tagFilter,
    getEffectiveTag,
  ]);

  const totalPages =
    filteredKeywords.length > 0
      ? Math.ceil(filteredKeywords.length / ITEMS_PER_PAGE)
      : 0;
  const paginatedKeywords = useMemo(() => {
    const start = currentPage * ITEMS_PER_PAGE;
    return filteredKeywords.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredKeywords, currentPage]);

  useEffect(() => {
    setCurrentPage(0);
  }, [tagFilter, showHidden]);

  // Max impressions for scaling bar (exclude below-threshold items)
  const maxImpressions = useMemo(
    () =>
      allKeywords.reduce(
        (max, kw) =>
          kw.isBelowThreshold ? max : Math.max(max, kw.impressions),
        0,
      ),
    [allKeywords],
  );

  const relevanceCounts = useMemo((): RelevanceCounts => {
    const counts: RelevanceCounts = {
      brand: 0,
      relevant: 0,
      location: 0,
      irrelevant: 0,
      competitor: 0,
      unclassified: 0,
      hidden: 0,
    };
    if (!hasData) return counts;

    for (const kw of allKeywords) {
      if (preferences.hiddenKeywords.has(keywordKey(kw.keyword))) {
        counts.hidden++;
        continue;
      }
      const tag = getEffectiveTag(kw);
      if (tag === "brand") counts.brand++;
      else if (tag === "relevant") counts.relevant++;
      else if (tag === "location") counts.location++;
      else if (tag === "irrelevant") counts.irrelevant++;
      else if (tag === "competitor") counts.competitor++;
      else counts.unclassified++;
    }
    return counts;
  }, [hasData, allKeywords, preferences.hiddenKeywords, getEffectiveTag]);

  return {
    data,
    isLoading,
    error,
    setError,
    selectedMonth,
    setSelectedMonth,
    currentPage,
    setCurrentPage,
    tagFilter,
    setTagFilter,
    showHidden,
    setShowHidden,
    hideDialogOpen,
    setHideDialogOpen,
    keywordToHide,
    hasData,
    hasError,
    filteredKeywords,
    paginatedKeywords,
    totalPages,
    maxImpressions,
    relevanceCounts,
    hasBelowThreshold,
    getEffectiveTag,
    handleHideKeyword,
    confirmHideKeyword,
    handleUnhideKeyword,
    handleTagChange,
    handleClearHidden,
  };
}
