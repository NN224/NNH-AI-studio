"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/keywords-table.tsx
// Keywords list with rankings, trends, and grid coverage

import { useState, useMemo, useEffect } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Grid3X3,
  Clock,
} from "lucide-react";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { KeywordData } from "@/app/data/insights";
import { formatTimeAgo, type TranslateFn } from "@/lib/format-time-ago";
import { useLocale } from "next-intl";
import { deleteKeyword } from "@/app/actions/keywords";
import { logError } from "@/lib/logger";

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

function RankBadge({ rank }: { rank: number | null }): React.JSX.Element {
  if (rank === null || rank > 100) {
    return (
      <div className="w-11 h-11 rounded-xl bg-zinc-800 border border-zinc-700/50 flex items-center justify-center">
        <span className="text-[10px] font-bold text-zinc-500">100+</span>
      </div>
    );
  }

  const config =
    rank <= 3
      ? {
          bg: "bg-emerald-500/15",
          border: "border-emerald-500/25",
          text: "text-emerald-400",
        }
      : rank <= 10
        ? {
            bg: "bg-blue-500/15",
            border: "border-blue-500/25",
            text: "text-blue-400",
          }
        : rank <= 20
          ? {
              bg: "bg-amber-500/15",
              border: "border-amber-500/25",
              text: "text-amber-400",
            }
          : {
              bg: "bg-red-500/15",
              border: "border-red-500/25",
              text: "text-red-400",
            };

  return (
    <div
      className={cn(
        "w-11 h-11 rounded-xl border flex items-center justify-center",
        config.bg,
        config.border,
      )}
    >
      <span className={cn("text-sm font-bold tabular-nums", config.text)}>
        {rank}
      </span>
    </div>
  );
}

// ============================================================================
// Change Indicator Component
// ============================================================================

function ChangeIndicator({
  currentRank,
  previousRank,
  t,
}: {
  currentRank: number | null;
  previousRank: number | null;
  t: ReturnType<typeof useTranslations>;
}): React.JSX.Element {
  if (currentRank === null || previousRank === null) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 bg-zinc-800/60 rounded-md px-1.5 py-0.5">
        <Minus className="w-3 h-3" />
        {t("new")}
      </span>
    );
  }

  const change = previousRank - currentRank;

  if (change === 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-zinc-500">
        <Minus className="w-3 h-3" />0
      </span>
    );
  }

  const isPositive = change > 0;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums",
        isPositive ? "text-emerald-400" : "text-red-400",
      )}
    >
      {isPositive ? (
        <TrendingUp className="w-3 h-3" />
      ) : (
        <TrendingDown className="w-3 h-3" />
      )}
      {isPositive ? "+" : ""}
      {change}
    </span>
  );
}

// ============================================================================
// Coverage Mini Bar Component
// ============================================================================

function CoverageMini({
  percentage,
}: {
  percentage: number;
}): React.JSX.Element {
  const color =
    percentage >= 80
      ? "bg-emerald-500"
      : percentage >= 50
        ? "bg-amber-500"
        : "bg-red-500";

  return (
    <div className="flex items-center gap-1.5">
      <Grid3X3 className="w-3 h-3 text-zinc-600" />
      <div className="w-12 h-1 bg-zinc-800 rounded-full overflow-hidden">
        <div
          className={cn("h-full rounded-full", color)}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-[10px] text-zinc-500 tabular-nums">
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
}: KeywordsTableProps): React.JSX.Element {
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
    <TooltipProvider delayDuration={200}>
      <div className="space-y-2">
        {/* Keyword cards */}
        <div
          className="max-h-[520px] overflow-y-auto pr-1 space-y-1.5"
          role="listbox"
          aria-label={t("keywords_rankings_table")}
        >
          {displayedKeywords.map((keyword, index) => {
            const isSelected = keyword.id === selectedKeywordId;
            const coverage = keyword.gridCoverage ?? null;
            const delay = needsPagination ? 0 : Math.min(index * 0.03, 0.3);
            const isRefreshing = refreshingIds.has(keyword.id);
            const isDeleting = deletingId === keyword.id;

            return (
              <motion.div
                key={keyword.id}
                role="option"
                aria-selected={isSelected}
                tabIndex={0}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay, duration: 0.2 }}
                className={cn(
                  "group relative rounded-xl border p-3 transition-all cursor-pointer",
                  isSelected
                    ? "border-indigo-500/40 bg-indigo-500/[0.06] ring-1 ring-indigo-500/20"
                    : "border-zinc-800/60 bg-zinc-900/40 hover:border-zinc-700/60 hover:bg-zinc-800/30",
                )}
                onClick={() => onSelectKeyword(keyword.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectKeyword(keyword.id);
                  }
                }}
              >
                {/* Top row: Rank badge + Keyword info + Actions */}
                <div className="flex items-center gap-3">
                  {/* Rank */}
                  <RankBadge rank={keyword.currentRank} />

                  {/* Keyword term + meta */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-100 truncate">
                        {keyword.term}
                      </span>
                      <ChangeIndicator
                        currentRank={keyword.currentRank}
                        previousRank={keyword.previousRank}
                        t={t}
                      />
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      {/* Last checked */}
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                        <Clock className="w-3 h-3" />
                        {keyword.lastCheck !== null &&
                        keyword.lastCheck !== undefined
                          ? formatTimeAgo(
                              new Date(keyword.lastCheck),
                              t as TranslateFn,
                              locale,
                            )
                          : t("never")}
                      </span>
                      {/* Coverage */}
                      {coverage !== null ? (
                        <CoverageMini percentage={coverage} />
                      ) : (
                        <span className="text-[11px] text-zinc-600">
                          {t("grid_not_configured")}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions - visible on hover or when selected */}
                  <div
                    className={cn(
                      "flex items-center gap-0.5 transition-opacity",
                      isSelected
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100",
                    )}
                  >
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className={cn(
                            "h-7 w-7 text-zinc-500 hover:text-indigo-400",
                            isSelected && "text-indigo-400",
                          )}
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewGeoGrid?.(keyword.id);
                          }}
                          aria-label={t("view_geo_grid")}
                        >
                          <Grid3X3 className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        {t("view_geo_grid")}
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="h-7 w-7 text-zinc-500 hover:text-white"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleRefreshKeyword(keyword.id);
                          }}
                          disabled={isRefreshing}
                          aria-label={t("refresh_keyword")}
                        >
                          <RefreshCw
                            className={cn(
                              "h-3.5 w-3.5",
                              isRefreshing && "animate-spin",
                            )}
                          />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        {t("refresh_keyword")}
                      </TooltipContent>
                    </Tooltip>

                    {hasLocationId && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="h-7 w-7 text-zinc-500 hover:text-red-400"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteKeyword(keyword.id);
                            }}
                            disabled={isDeleting}
                            aria-label={t("delete_keyword")}
                          >
                            {isDeleting ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs">
                          {t("delete_keyword")}
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Pagination */}
        {needsPagination && (
          <div className="flex items-center justify-between pt-2 border-t border-zinc-800/50">
            <span className="text-[11px] text-zinc-500">
              {t("showing_keywords", {
                start: currentPage * KEYWORDS_PER_PAGE + 1,
                end: Math.min(
                  (currentPage + 1) * KEYWORDS_PER_PAGE,
                  keywords.length,
                ),
                total: keywords.length,
              })}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 text-zinc-500 hover:text-white"
                onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                disabled={currentPage === 0}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </Button>
              <span className="text-[11px] text-zinc-500 min-w-[40px] text-center tabular-nums">
                {currentPage + 1}/{totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 text-zinc-500 hover:text-white"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages - 1, p + 1))
                }
                disabled={currentPage >= totalPages - 1}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog
          open={deleteConfirmOpen}
          onOpenChange={setDeleteConfirmOpen}
        >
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
    </TooltipProvider>
  );
}
