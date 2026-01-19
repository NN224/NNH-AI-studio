"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/rank-tracking-section.tsx
// Main Rank Tracking section with Geo-Grid and Keywords table

import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Trophy, Plus, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { KeywordData } from "@/app/data/insights";
import { GeoGridCard } from "./geo-grid-card";
import { KeywordsTable } from "./keywords-table";
import { SearchKeywordsCard } from "./search-keywords-card";

// ============================================================================
// Types
// ============================================================================

interface RankTrackingSectionProps {
  locationId: string;
  keywords: KeywordData[];
  mapsUri?: string | null;
  onAddKeyword?: () => void;
  onRefreshAll?: () => Promise<void>;
  isLoading?: boolean;
}

// ============================================================================
// Loading Skeleton Component
// ============================================================================

function LoadingSkeleton() {
  return (
    <section
      className="space-y-6"
      aria-busy="true"
      aria-label="Loading rank tracking data"
    >
      {/* Geo Grid Skeleton */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 25 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded" />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Keywords Table Skeleton */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

// ============================================================================
// Empty State Component
// ============================================================================

function EmptyState({ onAddKeyword }: { onAddKeyword?: () => void }) {
  const t = useTranslations("insights");

  return (
    <Card className="flex flex-col items-center justify-center p-12 text-center">
      <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center mb-4">
        <Trophy className="h-8 w-8 text-amber-500" />
      </div>
      <h3 className="text-lg font-semibold mb-2">{t("no_keywords_yet")}</h3>
      <p className="text-muted-foreground mb-4 max-w-md">
        {t("no_keywords_hint")}
      </p>
      {onAddKeyword && (
        <Button onClick={onAddKeyword}>
          <Plus className="h-4 w-4 mr-2" />
          {t("add_first_keyword")}
        </Button>
      )}
    </Card>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function RankTrackingSection({
  locationId,
  keywords,
  mapsUri,
  onAddKeyword,
  onRefreshAll,
  isLoading = false,
}: RankTrackingSectionProps) {
  const router = useRouter();
  const t = useTranslations("insights");
  const [selectedKeywordId, setSelectedKeywordId] = useState<string | null>(
    null,
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Track if we've done initial selection to avoid re-selecting
  const hasInitialSelectionRef = useRef(false);

  // Auto-select first keyword with geo-grid config (only once)
  useEffect(() => {
    if (keywords.length > 0 && !hasInitialSelectionRef.current) {
      setSelectedKeywordId(keywords[0].id);
      hasInitialSelectionRef.current = true;
    }
  }, [keywords]);

  // Show loading skeleton
  if (isLoading) {
    return <LoadingSkeleton />;
  }

  // Handle refresh all with error handling
  const handleRefreshAll = async () => {
    if (!onRefreshAll) return;

    setIsRefreshing(true);

    try {
      await onRefreshAll();
      toast.success(t("keywords_refreshed"));
    } catch (error) {
      console.error("[RankTracking] Refresh error:", error);
      toast.error(t("refresh_failed"));
    } finally {
      setIsRefreshing(false);
    }
  };

  // Show empty state if no keywords
  if (keywords.length === 0) {
    return <EmptyState onAddKeyword={onAddKeyword} />;
  }

  const selectedKeyword = keywords.find((k) => k.id === selectedKeywordId);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Geo-Grid Section */}
      {selectedKeyword && (
        <GeoGridCard
          keywordId={selectedKeyword.id}
          keywordTerm={selectedKeyword.term}
          mapsUri={mapsUri}
        />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        {/* Tracked Keywords */}
        <Card className="h-full flex flex-col">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{t("tracked_keywords_title")}</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {t("tracked_keywords_desc")}
                </p>
              </div>
              <div className="flex gap-2">
                {onRefreshAll && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRefreshAll}
                    disabled={isRefreshing}
                  >
                    <RefreshCw
                      className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`}
                    />
                    {t("refresh_all")}
                  </Button>
                )}
                {onAddKeyword && (
                  <Button size="sm" onClick={onAddKeyword}>
                    <Plus className="h-4 w-4 mr-2" />
                    {t("add_keyword")}
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 min-h-0">
            <KeywordsTable
              locationId={locationId}
              keywords={keywords}
              selectedKeywordId={selectedKeywordId}
              onSelectKeyword={setSelectedKeywordId}
              onKeywordDeleted={(id) => {
                if (selectedKeywordId === id) setSelectedKeywordId(null);
                onRefreshAll?.();
                router.refresh();
              }}
            />
          </CardContent>
        </Card>

        {/* Search Keywords from Google */}
        <SearchKeywordsCard
          locationId={locationId}
          className="h-full flex flex-col"
        />
      </div>
    </motion.div>
  );
}
