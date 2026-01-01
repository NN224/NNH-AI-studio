// app/(dashboard)/dashboard/rank-tracker/_components/rank-tracker-view.tsx
"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { KeywordWithLocation, SEORankingsStats } from "@/app/actions/seo-rankings";

// Components
import { PageHeader } from "./page-header";
import { StatsOverview } from "./stats-overview";
import { KeywordsTable } from "./keywords-table";
import { KeywordsCards } from "./keywords-cards";
import { EmptyState } from "./empty-state";
import { AddKeywordSheet } from "./add-keyword-sheet";
import { KeywordDetailSheet } from "./keyword-detail-sheet";

// Hooks & Actions
import { refreshKeywordRank, deleteKeyword } from "@/app/actions/rank-tracker";
import { toast } from "sonner";

interface RankTrackerViewProps {
  keywords: KeywordWithLocation[];
  locations: { id: string; name: string }[];
  stats: SEORankingsStats;
  initialLocationFilter?: string;
  initialView: "table" | "cards";
}

export function RankTrackerView({
  keywords: initialKeywords,
  locations,
  stats: initialStats,
  initialLocationFilter,
  initialView,
}: RankTrackerViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // State
  const [keywords, setKeywords] = useState(initialKeywords);
  const [view, setView] = useState<"table" | "cards">(initialView);
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState(initialLocationFilter || "all");
  const [refreshingIds, setRefreshingIds] = useState<Set<string>>(new Set());
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [selectedKeyword, setSelectedKeyword] = useState<KeywordWithLocation | null>(null);

  // Filter keywords
  const filteredKeywords = useMemo(() => {
    let result = [...keywords];
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(k =>
        k.term.toLowerCase().includes(q) ||
        k.location.name.toLowerCase().includes(q)
      );
    }
    
    if (locationFilter !== "all") {
      result = result.filter(k => k.location.id === locationFilter);
    }

    // Sort: ranked first (by rank ASC), then unranked
    return result.sort((a, b) => {
      const rankA = a.currentRank ?? 999;
      const rankB = b.currentRank ?? 999;
      return rankA - rankB;
    });
  }, [keywords, searchQuery, locationFilter]);

  // Recalculate stats based on current data
  const liveStats = useMemo(() => {
    const data = locationFilter === "all" ? keywords : filteredKeywords;
    return {
      totalKeywords: data.length,
      inTop3: data.filter(k => k.currentRank && k.currentRank <= 3).length,
      inTop10: data.filter(k => k.currentRank && k.currentRank <= 10).length,
      inTop20: data.filter(k => k.currentRank && k.currentRank <= 20).length,
      improved: data.filter(k => k.currentRank && k.previousRank && k.currentRank < k.previousRank).length,
      declined: data.filter(k => k.currentRank && k.previousRank && k.currentRank > k.previousRank).length,
      notRanking: data.filter(k => !k.currentRank).length,
      unchanged: data.filter(k => k.currentRank && k.previousRank && k.currentRank === k.previousRank).length,
    };
  }, [keywords, filteredKeywords, locationFilter]);

  // Update URL when filters change
  const updateUrl = useCallback((newLocation: string, newView: "table" | "cards") => {
    const params = new URLSearchParams(searchParams.toString());
    if (newLocation === "all") {
      params.delete("location");
    } else {
      params.set("location", newLocation);
    }
    params.set("view", newView);
    router.push(`?${params.toString()}`, { scroll: false });
  }, [router, searchParams]);

  // Handle view change
  const handleViewChange = (newView: "table" | "cards") => {
    setView(newView);
    updateUrl(locationFilter, newView);
  };

  // Handle location filter change
  const handleLocationChange = (newLocation: string) => {
    setLocationFilter(newLocation);
    updateUrl(newLocation, view);
  };

  // Refresh single keyword
  const handleRefresh = async (keywordId: string) => {
    const keyword = keywords.find(k => k.id === keywordId);
    if (!keyword) return;

    setRefreshingIds(prev => new Set(prev).add(keywordId));

    try {
      const result = await refreshKeywordRank({
        keywordId,
        locationId: keyword.location.id,
      });

      if (result.success && result.data) {
        const newRank = result.data.rank;
        toast.success(`Updated: ${keyword.term} → #${newRank || '100+'}`);
        
        setKeywords(prev => prev.map(k =>
          k.id === keywordId
            ? {
                ...k,
                previousRank: k.currentRank,
                currentRank: newRank,
                lastCheck: new Date(),
              }
            : k
        ));
      } else {
        toast.error(result.error || "Failed to refresh");
      }
    } catch {
      toast.error("Error refreshing rank");
    } finally {
      setRefreshingIds(prev => {
        const next = new Set(prev);
        next.delete(keywordId);
        return next;
      });
    }
  };

  // Refresh all visible keywords
  const handleRefreshAll = async () => {
    const toRefresh = filteredKeywords.slice(0, 20); // Limit to 20
    if (toRefresh.length === 0) return;

    toast.info(`Refreshing ${toRefresh.length} keywords...`);

    for (const keyword of toRefresh) {
      await handleRefresh(keyword.id);
      await new Promise(r => setTimeout(r, 300)); // Small delay
    }

    toast.success("All keywords refreshed!");
  };

  // Delete keyword
  const handleDelete = async (keywordId: string) => {
    const keyword = keywords.find(k => k.id === keywordId);
    if (!keyword) return;

    try {
      const result = await deleteKeyword({
        keywordId,
        locationId: keyword.location.id,
      });

      if (result.success) {
        toast.success("Keyword deleted");
        setKeywords(prev => prev.filter(k => k.id !== keywordId));
        if (selectedKeyword?.id === keywordId) {
          setSelectedKeyword(null);
        }
      } else {
        toast.error(result.error || "Failed to delete");
      }
    } catch {
      toast.error("Error deleting keyword");
    }
  };

  // Handle keyword added
  const handleKeywordAdded = () => {
    setAddSheetOpen(false);
    router.refresh();
  };

  // No locations - show connect prompt
  if (locations.length === 0) {
    return <EmptyState type="no-locations" />;
  }

  // No keywords - show add prompt
  if (keywords.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          onAddClick={() => setAddSheetOpen(true)}
          onRefreshAll={handleRefreshAll}
          isRefreshing={refreshingIds.size > 0}
          keywordsCount={0}
        />
        <EmptyState type="no-keywords" onAddClick={() => setAddSheetOpen(true)} />
        <AddKeywordSheet
          open={addSheetOpen}
          onOpenChange={setAddSheetOpen}
          locations={locations}
          onSuccess={handleKeywordAdded}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        onAddClick={() => setAddSheetOpen(true)}
        onRefreshAll={handleRefreshAll}
        isRefreshing={refreshingIds.size > 0}
        keywordsCount={filteredKeywords.length}
        view={view}
        onViewChange={handleViewChange}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        locationFilter={locationFilter}
        onLocationChange={handleLocationChange}
        locations={locations}
      />

      {/* Stats */}
      <StatsOverview stats={liveStats} />

      {/* Content */}
      {filteredKeywords.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-12 text-center">
          <p className="text-zinc-400">No keywords match your search</p>
        </div>
      ) : view === "table" ? (
        <KeywordsTable
          keywords={filteredKeywords}
          refreshingIds={refreshingIds}
          onRefresh={handleRefresh}
          onDelete={handleDelete}
          onSelect={setSelectedKeyword}
        />
      ) : (
        <KeywordsCards
          keywords={filteredKeywords}
          refreshingIds={refreshingIds}
          onRefresh={handleRefresh}
          onDelete={handleDelete}
          onSelect={setSelectedKeyword}
        />
      )}

      {/* Sheets */}
      <AddKeywordSheet
        open={addSheetOpen}
        onOpenChange={setAddSheetOpen}
        locations={locations}
        onSuccess={handleKeywordAdded}
      />

      <KeywordDetailSheet
        keyword={selectedKeyword}
        onClose={() => setSelectedKeyword(null)}
        onRefresh={handleRefresh}
        onDelete={handleDelete}
        isRefreshing={selectedKeyword ? refreshingIds.has(selectedKeyword.id) : false}
      />
    </div>
  );
}
