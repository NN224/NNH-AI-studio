"use client";

import { useEmbeddingStats } from "./use-embedding-stats";
import { useSemanticSearch } from "./use-semantic-search";
import { useUpgradeToast } from "./use-upgrade-toast";
import { SearchHeader } from "./search-header";
import { EmbeddingStatsCard } from "./embedding-stats-card";
import { SearchControlsCard } from "./search-controls-card";
import { SearchResultsCard } from "./search-results-card";
import { NoResultsCard } from "./no-results-card";

interface SemanticSearchProps {
  locationId: string;
}

export function SemanticSearch({
  locationId,
}: SemanticSearchProps): React.JSX.Element {
  const showUpgradeToast = useUpgradeToast();

  const {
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
  } = useSemanticSearch({ locationId, showUpgradeToast });

  const { stats, isGeneratingEmbeddings, generateEmbeddings } =
    useEmbeddingStats({ locationId, showUpgradeToast });

  return (
    <div className="space-y-6">
      <SearchHeader fromCache={fromCache} />

      {/* Embedding Stats */}
      {stats && (
        <EmbeddingStatsCard
          stats={stats}
          isGenerating={isGeneratingEmbeddings}
          onGenerate={(type) => void generateEmbeddings(type)}
        />
      )}

      {/* Search Controls */}
      <SearchControlsCard
        query={query}
        onQueryChange={setQuery}
        onSearch={performSearch}
        isLoading={isLoading}
        searchType={searchType}
        onSearchTypeChange={setSearchType}
        threshold={threshold}
        onThresholdChange={setThreshold}
        limit={limit}
        onLimitChange={setLimit}
        useCache={useCache}
        onUseCacheChange={setUseCache}
      />

      {/* Search Results */}
      {results.length > 0 && (
        <SearchResultsCard results={results} searchType={searchType} />
      )}

      {results.length === 0 && query && !isLoading && <NoResultsCard />}
    </div>
  );
}
