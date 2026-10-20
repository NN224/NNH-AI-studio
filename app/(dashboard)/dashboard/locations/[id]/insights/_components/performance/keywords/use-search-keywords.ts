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
import type {
  RelevanceTag,
  TagFilter,
  KeywordPreferences,
  RelevanceCounts,
  KeywordItem,
} from "./types";
import { resolveEffectiveRelevance } from "./keyword-relevance";
import {
  loadKeywordPreferences,
  saveKeywordPreferences,
} from "./keyword-storage";

const ITEMS_PER_PAGE = 10;

interface UseSearchKeywordsParams {
  locationId: string;
  locationName?: string;
  categories?: string[];
  failedLoadMsg: string;
  t: (key: string) => string;
}

export function useSearchKeywords({
  locationId,
  locationName,
  categories,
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

  useEffect(() => {
    setPreferences(loadKeywordPreferences(locationId));
  }, [locationId]);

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
      hiddenKeywords: new Set(preferences.hiddenKeywords).add(keywordToHide.id),
      tagOverrides: preferences.tagOverrides,
    };
    setPreferences(newPrefs);
    saveKeywordPreferences(locationId, newPrefs);
    toast.success(t("keyword_hidden"));
    setHideDialogOpen(false);
    setKeywordToHide(null);
  }, [keywordToHide, preferences, locationId, t]);

  const handleUnhideKeyword = useCallback(
    (keywordId: string) => {
      const newHidden = new Set(preferences.hiddenKeywords);
      newHidden.delete(keywordId);
      const newPrefs: KeywordPreferences = {
        hiddenKeywords: newHidden,
        tagOverrides: preferences.tagOverrides,
      };
      setPreferences(newPrefs);
      saveKeywordPreferences(locationId, newPrefs);
      toast.success(t("keyword_unhidden"));
    },
    [preferences, locationId, t],
  );

  const handleTagChange = useCallback(
    (keywordId: string, tag: RelevanceTag) => {
      const newOverrides = new Map(preferences.tagOverrides);
      newOverrides.set(keywordId, tag);
      const newPrefs: KeywordPreferences = {
        hiddenKeywords: preferences.hiddenKeywords,
        tagOverrides: newOverrides,
      };
      setPreferences(newPrefs);
      saveKeywordPreferences(locationId, newPrefs);
      toast.success(t("keyword_tag_updated"));
    },
    [preferences, locationId, t],
  );

  const handleClearHidden = useCallback(() => {
    const newPrefs: KeywordPreferences = {
      hiddenKeywords: new Set(),
      tagOverrides: preferences.tagOverrides,
    };
    setPreferences(newPrefs);
    saveKeywordPreferences(locationId, newPrefs);
    toast.success(t("hidden_keywords_cleared"));
    setShowHidden(false);
  }, [preferences, locationId, t]);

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

        if (result.success && result.data !== null && result.data !== undefined) {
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
        kw.id,
        kw.keyword,
        kw.relevance,
        preferences.tagOverrides,
        locationName,
        categories,
      ),
    [preferences.tagOverrides, locationName, categories],
  );

  const filteredKeywords = useMemo(() => {
    if (!hasData) return [];
    return allKeywords.filter((kw) => {
      const isHidden = preferences.hiddenKeywords.has(kw.id);
      if (showHidden) return isHidden;
      if (isHidden) return false;
      if (tagFilter !== "all" && tagFilter !== "hidden") {
        return getEffectiveTag(kw) === tagFilter;
      }
      return true;
    });
  }, [hasData, allKeywords, preferences.hiddenKeywords, showHidden, tagFilter, getEffectiveTag]);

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
      relevant: 0,
      location: 0,
      irrelevant: 0,
      competitor: 0,
      unclassified: 0,
      hidden: 0,
    };
    if (!hasData) return counts;

    for (const kw of allKeywords) {
      if (preferences.hiddenKeywords.has(kw.id)) {
        counts.hidden++;
        continue;
      }
      const tag = getEffectiveTag(kw);
      if (tag === "relevant") counts.relevant++;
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
