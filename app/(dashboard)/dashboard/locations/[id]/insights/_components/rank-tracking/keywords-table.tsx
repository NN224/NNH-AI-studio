"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/keywords-table.tsx
// Keywords table with rankings, trends, and grid coverage

import { useState, useMemo, useEffect } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Map as MapIcon,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import type { KeywordData } from "@/app/data/insights";
import { formatTimeAgo, type TranslateFn } from "@/lib/format-time-ago";
import { useLocale } from "next-intl";
import { deleteKeyword } from "@/app/actions/keywords";
import { logError } from '@/lib/logger/newrelic';

// ============================================================================
// Types
// ============================================================================

interface KeywordsTableProps {
  locationId?: string;
  keywords: KeywordData[];
  selectedKeywordId: string | null;
  onSelectKeyword: (id: string) => void;
  onRefreshKeyword?: (keywordId: string) => Promise<void>;
  onViewGeoGrid?: (keywordId: string) => void;
  onKeywordDeleted?: (keywordId: string) => void;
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

function RankBadge({ rank }: { rank: number | null }): JSX.Element {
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
}): JSX.Element {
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

function CoverageBar({ percentage }: { percentage: number }): JSX.Element {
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
  locationId,
  keywords,
  selectedKeywordId,
  onSelectKeyword,
  onRefreshKeyword,
  onViewGeoGrid,
  onKeywordDeleted,
}: KeywordsTableProps): JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale();
  const router = useRouter();
  // Use Set to track multiple concurrent refresh operations
  const [refreshingIds, setRefreshingIds] = useState<Set<string>>(new Set());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [keywordToDelete, setKeywordToDelete] = useState<string | null>(null);
  // Pagination state (only used for large lists)
  const [currentPage, setCurrentPage] = useState(0);

  const hasLocationId =
    locationId !== null && locationId !== undefined && locationId !== "";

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

  const handleRefreshKeyword = async (keywordId: string): Promise<void> => {
    // Skip if no handler or this keyword is already refreshing
    if (onRefreshKeyword === undefined || refreshingIds.has(keywordId)) return;

    // Add to refreshing set
    setRefreshingIds((prev) => new Set(prev).add(keywordId));

    try {
      await onRefreshKeyword(keywordId);
      toast.success(t("keyword_refreshed"));
    } catch (error) {
      logError("[KeywordsTable] Refresh error:", error);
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

  const handleDeleteKeyword = (keywordId: string): void => {
    if (!hasLocationId) {
      toast.error(t("keyword_missing_location"));
      return;
    }

    // Open confirmation dialog
    setKeywordToDelete(keywordId);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async (): Promise<void> => {
    if (keywordToDelete === null || !hasLocationId) return;

    setDeletingId(keywordToDelete);
    setDeleteConfirmOpen(false);

    try {
      const result = await deleteKeyword({
        keywordId: keywordToDelete,
        locationId,
      });
      if (result.success) {
        toast.success(t("keyword_deleted"));
        onKeywordDeleted?.(keywordToDelete);
        router.refresh();
      } else {
        toast.error(result.error ?? t("keyword_delete_failed"));
      }
    } catch (error) {
      logError("[KeywordsTable] Delete error:", error);
      toast.error(t("keyword_delete_failed"));
    } finally {
      setDeletingId(null);
      setKeywordToDelete(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="max-h-[520px] overflow-y-auto pr-1">
        <table className="w-full" aria-label={t("keywords_rankings_table")}>
          {/* Screen reader only header */}
          <thead className="sr-only">
            <tr>
              <th>{t("keyword")}</th>
              <th>{t("current_rank")}</th>
              <th>{t("change")}</th>
              <th>{t("coverage")}</th>
              <th>{t("actions")}</th>
            </tr>
          </thead>

          {/* Table body */}
          <tbody className="divide-y divide-zinc-800">
            {displayedKeywords.map((keyword, index) => {
              const isSelected = keyword.id === selectedKeywordId;
              // Use actual coverage from geo-grid results, or null if not configured
              const coverage = keyword.gridCoverage ?? null;
              // Disable stagger when pagination is active to avoid cumulative delays
              const delay = needsPagination ? 0 : Math.min(index * 0.03, 0.3);

              return (
                <motion.tr
                  key={keyword.id}
                  aria-selected={isSelected}
                  tabIndex={0}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay }}
                  className={cn(
                    "transition-all",
                    isSelected
                      ? "bg-indigo-500/5"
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
                  <td
                    className={cn(
                      "py-4 px-4",
                      isSelected && "border-l-2 border-l-indigo-500",
                    )}
                  >
                    <div className="font-medium mb-1">{keyword.term}</div>
                    <div className="text-xs text-zinc-500">
                      {t("last_checked")}{" "}
                      {keyword.lastCheck !== null &&
                      keyword.lastCheck !== undefined &&
                      keyword.lastCheck !== ""
                        ? formatTimeAgo(
                            new Date(keyword.lastCheck),
                            t as TranslateFn,
                            locale,
                          )
                        : t("never")}
                    </div>
                  </td>

                  {/* Current Rank */}
                  <td className="py-4 px-4 text-center min-w-[80px]">
                    <RankBadge rank={keyword.currentRank} />
                  </td>

                  {/* Change */}
                  <td className="py-4 px-4 text-center min-w-[80px]">
                    <ChangeBadge
                      currentRank={keyword.currentRank}
                      previousRank={keyword.previousRank}
                    />
                  </td>

                  {/* Grid Coverage */}
                  <td className="py-4 px-4 min-w-[140px]">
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
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className={cn(
                          "text-zinc-400",
                          isSelected && "text-indigo-400 bg-indigo-500/10",
                        )}
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewGeoGrid?.(keyword.id);
                        }}
                        aria-label={t("view_geo_grid")}
                      >
                        <MapIcon className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-zinc-400 hover:text-white"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleRefreshKeyword(keyword.id);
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
                      {hasLocationId && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-red-400 hover:text-red-500"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteKeyword(keyword.id);
                          }}
                          disabled={deletingId === keyword.id}
                          aria-label={t("delete_keyword")}
                        >
                          {deletingId === keyword.id ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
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

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("keyword_delete_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("keyword_delete_confirm")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                void confirmDelete();
              }}
            >
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
