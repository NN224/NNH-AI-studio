"use client";

import { useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { logError } from "@/lib/logger";
import { isUpgradeRequired } from "./is-upgrade-required";
import type { SearchType, SemanticSearchResult } from "./semantic-search-types";

interface UseSemanticSearchOptions {
  locationId: string;
  showUpgradeToast: (data: { upgradeUrl?: unknown }) => void;
}

export function useSemanticSearch({
  locationId,
  showUpgradeToast,
}: UseSemanticSearchOptions): {
  query: string;
  setQuery: (value: string) => void;
  results: SemanticSearchResult[];
  isLoading: boolean;
  searchType: SearchType;
  setSearchType: (value: SearchType) => void;
  threshold: number[];
  setThreshold: (value: number[]) => void;
  limit: number[];
  setLimit: (value: number[]) => void;
  useCache: boolean;
  setUseCache: (value: boolean) => void;
  fromCache: boolean;
  performSearch: () => Promise<void>;
} {
  const tCommon = useTranslations("common");

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SemanticSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchType, setSearchType] = useState<SearchType>("reviews");
  const [threshold, setThreshold] = useState([0.7]);
  const [limit, setLimit] = useState([10]);
  const [useCache, setUseCache] = useState(true);
  const [fromCache, setFromCache] = useState(false);

  const performSearch = useCallback(async () => {
    if (!query.trim()) return;

    setIsLoading(true);
    setFromCache(false);

    try {
      const params = new URLSearchParams({
        query,
        locationId,
        type: searchType,
        limit: limit[0].toString(),
        threshold: threshold[0].toString(),
        useCache: useCache.toString(),
      });

      const response = await fetch(`/api/semantic-search?${params}`);
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 403 && isUpgradeRequired(data)) {
          showUpgradeToast(data);
          return;
        }
        throw new Error(data.error ?? tCommon("search_failed"));
      }

      setResults(data.data);
      setFromCache(data.fromCache);
    } catch (error) {
      logError("Search error:", error);
      toast.error(error instanceof Error ? error.message : tCommon("search_failed"));
    } finally {
      setIsLoading(false);
    }
  }, [
    query,
    locationId,
    searchType,
    threshold,
    limit,
    useCache,
    showUpgradeToast,
    tCommon,
  ]);

  return {
    query,
    setQuery,
    results,
    isLoading,
    searchType,
    setSearchType,
    threshold,
    setThreshold,
    limit,
    setLimit,
    useCache,
    setUseCache,
    fromCache,
    performSearch,
  };
}
