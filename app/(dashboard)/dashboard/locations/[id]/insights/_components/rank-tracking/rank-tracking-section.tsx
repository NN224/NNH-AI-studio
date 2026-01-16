"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/rank-tracking-section.tsx
// Main Rank Tracking section with Geo-Grid and Keywords table

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Trophy, Plus, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { KeywordData } from "@/app/data/insights";
import { GeoGridCard } from "./geo-grid-card";
import { KeywordsTable } from "./keywords-table";

// ============================================================================
// Types
// ============================================================================

interface RankTrackingSectionProps {
  keywords: KeywordData[];
  onAddKeyword?: () => void;
  onRefreshAll?: () => void;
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
  keywords,
  onAddKeyword,
  onRefreshAll,
}: RankTrackingSectionProps) {
  const t = useTranslations("insights");
  const [selectedKeywordId, setSelectedKeywordId] = useState<string | null>(
    null,
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Auto-select first keyword with geo-grid config
  useEffect(() => {
    if (keywords.length > 0 && !selectedKeywordId) {
      setSelectedKeywordId(keywords[0].id);
    }
  }, [keywords, selectedKeywordId]);

  // Handle refresh all
  const handleRefreshAll = async () => {
    if (!onRefreshAll) return;
    setIsRefreshing(true);
    await onRefreshAll();
    setIsRefreshing(false);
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
        />
      )}

      {/* Keywords Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{t("keyword_rankings")}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {t("keywords_tracked", { count: keywords.length })}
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
        <CardContent>
          <KeywordsTable
            keywords={keywords}
            selectedKeywordId={selectedKeywordId}
            onSelectKeyword={setSelectedKeywordId}
          />
        </CardContent>
      </Card>
    </motion.div>
  );
}
