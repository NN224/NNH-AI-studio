"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/keywords-table.tsx
// Keywords table with rankings, trends, and grid coverage

import { useState, useMemo, useEffect } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Map,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { KeywordData } from "@/app/data/insights";

// ============================================================================
// Types
// ============================================================================

interface KeywordsTableProps {
  keywords: KeywordData[];
  selectedKeywordId: string | null;
  onSelectKeyword: (id: string) => void;
  onRefreshKeyword?: (keywordId: string) => Promise<void>;
}

// ============================================================================
// Constants
// ============================================================================

/** Number of keywords to display per page */
const KEYWORDS_PER_PAGE = 20;

/** Threshold for enabling pagination (smaller lists don't need it) */
const PAGINATION_THRESHOLD = 25;

// ============================================================================
// Rank Badge Component
// ============================================================================

function RankBadge({ rank }: { rank: number | null }) {
  if (rank === null || rank > 100) {
    return (
      <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-zinc-700 text-zinc-400 font-bold text-sm">
        100+
      </span>
    );
  }

  const color =
    rank <= 3
      ? "bg-emerald-500/20 text-emerald-500"
      : rank <= 10
        ? "bg-amber-500/20 text-amber-500"
        : rank <= 20
          ? "bg-orange-500/20 text-orange-500"
          : "bg-red-500/20 text-red-500";

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center w-10 h-10 rounded-full font-bold text-sm",
        color,
      )}
    >
      #{rank}
    </span>
  );
}

// ============================================================================
// Change Badge Component
// ============================================================================

function ChangeBadge({
  currentRank,
  previousRank,
}: {
  currentRank: number | null;
  previousRank: number | null;
}) {
  const t = useTranslations("insights");

  if (currentRank === null || previousRank === null) {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-zinc-700/50 text-zinc-400 border-zinc-600"
      >
        <Minus className="h-3 w-3" />
        {t("new")}
      </Badge>
    );
  }

  const change = previousRank - currentRank;

  if (change === 0) {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-zinc-700/50 text-zinc-400 border-zinc-600"
      >
        <Minus className="h-3 w-3" />0
      </Badge>
    );
  }

  const isPositive = change > 0;

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1",
        isPositive
          ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
          : "bg-red-500/10 text-red-500 border-red-500/20",
      )}
    >
      {isPositive ? (
        <TrendingUp className="h-3 w-3" />
      ) : (
        <TrendingDown className="h-3 w-3" />
      )}
      {isPositive ? "+" : ""}
      {change}
    </Badge>
  );
}

// ============================================================================
// Coverage Bar Component
// ============================================================================

function CoverageBar({ percentage }: { percentage: number }) {
  const color =
    percentage >= 80
      ? "bg-emerald-500"
      : percentage >= 50
        ? "bg-amber-500"
        : "bg-red-500";

  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <motion.div
          className={cn("h-full rounded-full", color)}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
      <span className="text-xs text-zinc-400 min-w-[35px] text-right">
        {percentage}%
      </span>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function KeywordsTable({
  keywords,
  selectedKeywordId,
  onSelectKeyword,
  onRefreshKeyword,
}: KeywordsTableProps) {
  const t = useTranslations("insights");
  // Use Set to track multiple concurrent refresh operations
  const [refreshingIds, setRefreshingIds] = useState<Set<string>>(new Set());
  // Pagination state (only used for large lists)
  const [currentPage, setCurrentPage] = useState(0);

  // Determine if pagination is needed
  const needsPagination = keywords.length > PAGINATION_THRESHOLD;
  const totalPages = Math.ceil(keywords.length / KEYWORDS_PER_PAGE);

  // Get keywords for current page (or all if pagination not needed)
  const displayedKeywords = useMemo(() => {
    if (!needsPagination) return keywords;
    const start = currentPage * KEYWORDS_PER_PAGE;
    return keywords.slice(start, start + KEYWORDS_PER_PAGE);
  }, [keywords, currentPage, needsPagination]);

  // Reset to first page when keywords list changes
  useEffect(() => {
    setCurrentPage(0);
  }, [keywords.length]);

  const handleRefreshKeyword = async (keywordId: string) => {
    // Skip if no handler or this keyword is already refreshing
    if (!onRefreshKeyword || refreshingIds.has(keywordId)) return;

    // Add to refreshing set
    setRefreshingIds((prev) => new Set(prev).add(keywordId));

    try {
      await onRefreshKeyword(keywordId);
      toast.success(t("keyword_refreshed"));
    } catch (error) {
      console.error("[KeywordsTable] Refresh error:", error);
      toast.error(t("keyword_refresh_failed"));
    } finally {
      // Remove from refreshing set
      setRefreshingIds((prev) => {
        const next = new Set(prev);
        next.delete(keywordId);
        return next;
      });
    }
  };

  return (
    <div role="table" aria-label={t("keywords_rankings_table")}>
      {/* Screen reader only header */}
      <div role="rowgroup" className="sr-only">
        <div role="row">
          <div role="columnheader">{t("keyword")}</div>
          <div role="columnheader">{t("current_rank")}</div>
          <div role="columnheader">{t("change")}</div>
          <div role="columnheader">{t("coverage")}</div>
          <div role="columnheader">{t("actions")}</div>
        </div>
      </div>

      {/* Table body */}
      <div role="rowgroup" className="divide-y divide-zinc-800">
        {displayedKeywords.map((keyword, index) => {
          const isSelected = keyword.id === selectedKeywordId;
          // Use actual coverage from geo-grid results, or null if not configured
          const coverage = keyword.gridCoverage ?? null;

          return (
            <motion.div
              key={keyword.id}
              role="row"
              aria-selected={isSelected}
              tabIndex={0}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.03, 0.3) }}
              className={cn(
                "flex items-center gap-4 p-4 transition-all",
                isSelected
                  ? "bg-indigo-500/5 border-l-2 border-l-indigo-500"
                  : "hover:bg-white/[0.02] cursor-pointer",
              )}
              onClick={() => !isSelected && onSelectKeyword(keyword.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectKeyword(keyword.id);
                }
              }}
            >
              {/* Keyword Info */}
              <div role="cell" className="flex-1">
                <div className="font-medium mb-1">{keyword.term}</div>
                <div className="text-xs text-zinc-500">
                  {t("last_checked")}{" "}
                  {keyword.lastCheck
                    ? formatTimeAgo(new Date(keyword.lastCheck))
                    : t("never")}
                </div>
              </div>

              {/* Current Rank */}
              <div role="cell" className="text-center min-w-[80px]">
                <RankBadge rank={keyword.currentRank} />
              </div>

              {/* Change */}
              <div role="cell" className="text-center min-w-[80px]">
                <ChangeBadge
                  currentRank={keyword.currentRank}
                  previousRank={keyword.previousRank}
                />
              </div>

              {/* Grid Coverage */}
              <div role="cell" className="min-w-[140px]">
                {coverage !== null ? (
                  <CoverageBar percentage={coverage} />
                ) : (
                  <Badge
                    variant="outline"
                    className="text-xs text-zinc-500 border-zinc-700"
                  >
                    {t("grid_not_configured")}
                  </Badge>
                )}
              </div>

              {/* Actions */}
              <div role="cell" className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className={cn(
                    "text-zinc-400",
                    isSelected && "text-indigo-400 bg-indigo-500/10",
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    // Selection handled by parent div
                  }}
                  aria-label={t("view_geo_grid")}
                >
                  <Map className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-zinc-400 hover:text-white"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRefreshKeyword(keyword.id);
                  }}
                  disabled={refreshingIds.has(keyword.id)}
                  aria-label={t("refresh_keyword")}
                >
                  <RefreshCw
                    className={cn(
                      "h-4 w-4",
                      refreshingIds.has(keyword.id) && "animate-spin",
                    )}
                  />
                </Button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Pagination Controls - Only show for large lists */}
      {needsPagination && (
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-zinc-800">
          <span className="text-xs text-zinc-500">
            {t("showing_keywords", {
              start: currentPage * KEYWORDS_PER_PAGE + 1,
              end: Math.min(
                (currentPage + 1) * KEYWORDS_PER_PAGE,
                keywords.length,
              ),
              total: keywords.length,
            })}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-zinc-400 min-w-[60px] text-center">
              {currentPage + 1} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages - 1, p + 1))
              }
              disabled={currentPage >= totalPages - 1}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatTimeAgo(date: Date): string {
  // Validate date
  if (!date || isNaN(date.getTime())) {
    return "Never";
  }

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  // Handle future dates
  if (diffMs < 0) {
    return "Just now";
  }

  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) {
    return "Just now";
  } else if (diffMins < 60) {
    return `${diffMins}m ago`;
  } else if (diffHours < 24) {
    return `${diffHours}h ago`;
  } else if (diffDays < 30) {
    return `${diffDays}d ago`;
  } else {
    return date.toLocaleDateString();
  }
}
