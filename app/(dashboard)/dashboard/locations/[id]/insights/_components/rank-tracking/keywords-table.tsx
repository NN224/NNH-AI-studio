"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/keywords-table.tsx
// Keywords list with rankings, trends, and grid coverage

import { useState, useMemo, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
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
  Search,
  X,
  Filter,
  CheckSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { GeoGridSetup } from "./geo-grid-setup";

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
  /** Location center for geo-grid configuration */
  locationCenter?: { lat: number; lng: number };
  /** Callback when a keyword's geo-grid is configured */
  onKeywordConfigured?: (keywordId: string) => void;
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

function RankBadge({
  rank,
  t,
}: {
  rank: number | null;
  t: ReturnType<typeof useTranslations>;
}): React.JSX.Element {
  if (rank === null || rank > 100) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="w-11 h-11 rounded-xl bg-zinc-800 border border-zinc-700/50 flex items-center justify-center cursor-help">
            <span className="text-[10px] font-bold text-zinc-500">100+</span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs max-w-[200px]">
          {t("rank_not_in_top_100")}
        </TooltipContent>
      </Tooltip>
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
// Filter Types
// ============================================================================

type StatusFilter = "all" | "configured" | "not_configured";

interface FilterState {
  search: string;
  status: StatusFilter;
}

// ============================================================================
// Filter Toolbar Component
// ============================================================================

function FilterToolbar({
  filters,
  onFiltersChange,
  totalCount,
  filteredCount,
  t,
}: {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  totalCount: number;
  filteredCount: number;
  t: ReturnType<typeof useTranslations>;
}): React.JSX.Element {
  const hasActiveFilters = filters.search !== "" || filters.status !== "all";
  const showingFiltered = filteredCount < totalCount;

  return (
    <div className="flex flex-col gap-2 mb-3">
      <div className="flex items-center gap-2">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
          <Input
            type="text"
            placeholder={t("search_keywords_placeholder")}
            value={filters.search}
            onChange={(e) =>
              onFiltersChange({ ...filters, search: e.target.value })
            }
            className="h-8 pl-8 pr-8 text-sm bg-zinc-900/50 border-zinc-800 focus:border-zinc-700"
          />
          {filters.search !== "" && (
            <button
              type="button"
              onClick={() => onFiltersChange({ ...filters, search: "" })}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status Filter */}
        <Select
          value={filters.status}
          onValueChange={(value) =>
            onFiltersChange({ ...filters, status: value as StatusFilter })
          }
        >
          <SelectTrigger className="w-[140px] h-8 text-xs bg-zinc-900/50 border-zinc-800">
            <Filter className="w-3 h-3 mr-1.5 text-zinc-500" />
            <SelectValue />
          </SelectTrigger>
          <CustomSelectContent>
            <SelectItem value="all">{t("filter_all")}</SelectItem>
            <SelectItem value="configured">{t("filter_configured")}</SelectItem>
            <SelectItem value="not_configured">
              {t("filter_not_configured")}
            </SelectItem>
          </CustomSelectContent>
        </Select>

        {/* Clear Filters */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs text-zinc-500 hover:text-zinc-300"
            onClick={() => onFiltersChange({ search: "", status: "all" })}
          >
            <X className="w-3 h-3 mr-1" />
            {t("clear_filters")}
          </Button>
        )}
      </div>

      {/* Filter results count */}
      {showingFiltered && (
        <p className="text-[11px] text-zinc-500">
          {t("showing_filtered", { count: filteredCount, total: totalCount })}
        </p>
      )}
    </div>
  );
}

// ============================================================================
// Bulk Actions Toolbar Component
// ============================================================================

function BulkActionsToolbar({
  selectedCount,
  onClearSelection,
  onBulkDelete,
  isDeleting,
  t,
}: {
  selectedCount: number;
  onClearSelection: () => void;
  onBulkDelete: () => void;
  isDeleting: boolean;
  t: ReturnType<typeof useTranslations>;
}): React.JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex items-center justify-between gap-3 p-2.5 mb-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20"
    >
      <div className="flex items-center gap-2">
        <CheckSquare className="w-4 h-4 text-indigo-400" />
        <span className="text-sm font-medium text-indigo-300">
          {t("selected_count", { count: selectedCount })}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs text-zinc-400 hover:text-zinc-200"
          onClick={onClearSelection}
        >
          {t("clear_selection")}
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="destructive"
          size="sm"
          className="h-7 text-xs"
          onClick={onBulkDelete}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <RefreshCw className="w-3 h-3 mr-1.5 animate-spin" />
          ) : (
            <Trash2 className="w-3 h-3 mr-1.5" />
          )}
          {t("delete_selected")}
        </Button>
      </div>
    </motion.div>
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
  locationCenter,
  onKeywordConfigured,
}: KeywordsTableProps): React.JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale();
  const router = useRouter();

  // Selection state for bulk actions
  const [checkedKeywords, setCheckedKeywords] = useState<Set<string>>(
    new Set(),
  );

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    search: "",
    status: "all",
  });

  // Use Set to track multiple concurrent refresh operations
  const [refreshingIds, setRefreshingIds] = useState<Set<string>>(new Set());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [keywordToDelete, setKeywordToDelete] = useState<string | null>(null);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);

  // Pagination state (only used for large lists)
  const [currentPage, setCurrentPage] = useState(0);

  const hasLocationId =
    locationId !== null && locationId !== undefined && locationId !== "";

  // Filter keywords based on search and status
  const filteredKeywords = useMemo(() => {
    return keywords.filter((kw) => {
      // Search filter
      if (
        filters.search !== "" &&
        !kw.term.toLowerCase().includes(filters.search.toLowerCase())
      ) {
        return false;
      }

      // Status filter
      if (filters.status === "configured" && kw.gridCoverage === undefined) {
        return false;
      }
      if (
        filters.status === "not_configured" &&
        kw.gridCoverage !== undefined
      ) {
        return false;
      }

      return true;
    });
  }, [keywords, filters]);

  // Determine if pagination is needed (based on filtered results)
  const needsPagination = filteredKeywords.length > PAGINATION_THRESHOLD;
  const totalPages = Math.ceil(filteredKeywords.length / KEYWORDS_PER_PAGE);

  // Get keywords for current page (or all if pagination not needed)
  const displayedKeywords = useMemo(() => {
    if (!needsPagination) return filteredKeywords;
    const start = currentPage * KEYWORDS_PER_PAGE;
    return filteredKeywords.slice(start, start + KEYWORDS_PER_PAGE);
  }, [filteredKeywords, currentPage, needsPagination]);

  // Reset to first page when keywords list or filters change
  useEffect(() => {
    setCurrentPage(0);
  }, [keywords.length, filters]);

  // Clear selection when keywords change
  useEffect(() => {
    setCheckedKeywords(new Set());
  }, [keywords]);

  // Selection handlers
  const handleToggleKeyword = useCallback((keywordId: string) => {
    setCheckedKeywords((prev) => {
      const next = new Set(prev);
      if (next.has(keywordId)) {
        next.delete(keywordId);
      } else {
        next.add(keywordId);
      }
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    const allDisplayedIds = displayedKeywords.map((k) => k.id);
    const allSelected = allDisplayedIds.every((id) => checkedKeywords.has(id));

    if (allSelected) {
      // Deselect all displayed
      setCheckedKeywords((prev) => {
        const next = new Set(prev);
        allDisplayedIds.forEach((id) => next.delete(id));
        return next;
      });
    } else {
      // Select all displayed
      setCheckedKeywords((prev) => {
        const next = new Set(prev);
        allDisplayedIds.forEach((id) => next.add(id));
        return next;
      });
    }
  }, [displayedKeywords, checkedKeywords]);

  const handleClearSelection = useCallback(() => {
    setCheckedKeywords(new Set());
  }, []);

  // Check if all displayed keywords are selected
  const allDisplayedSelected =
    displayedKeywords.length > 0 &&
    displayedKeywords.every((k) => checkedKeywords.has(k.id));
  const someDisplayedSelected =
    displayedKeywords.some((k) => checkedKeywords.has(k.id)) &&
    !allDisplayedSelected;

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

  // Bulk delete handler
  const handleBulkDelete = (): void => {
    if (checkedKeywords.size === 0 || !hasLocationId) return;
    setBulkDeleteConfirmOpen(true);
  };

  const confirmBulkDelete = async (): Promise<void> => {
    if (checkedKeywords.size === 0 || !hasLocationId) return;

    setIsBulkDeleting(true);
    setBulkDeleteConfirmOpen(false);

    const idsToDelete = Array.from(checkedKeywords);
    let successCount = 0;
    let failCount = 0;

    for (const keywordId of idsToDelete) {
      try {
        const result = await deleteKeyword({
          keywordId,
          locationId,
        });
        if (result.success) {
          successCount++;
          onKeywordDeleted?.(keywordId);
        } else {
          failCount++;
        }
      } catch {
        failCount++;
      }
    }

    if (successCount > 0) {
      toast.success(t("bulk_delete_success", { count: successCount }));
    }
    if (failCount > 0) {
      toast.error(t("bulk_delete_partial_fail", { count: failCount }));
    }

    setCheckedKeywords(new Set());
    setIsBulkDeleting(false);
    router.refresh();
  };

  const hasCheckedKeywords = checkedKeywords.size > 0;

  return (
    <TooltipProvider delayDuration={200}>
      <div className="space-y-2">
        {/* Filter Toolbar */}
        <FilterToolbar
          filters={filters}
          onFiltersChange={setFilters}
          totalCount={keywords.length}
          filteredCount={filteredKeywords.length}
          t={t}
        />

        {/* Bulk Actions Toolbar */}
        <AnimatePresence>
          {hasCheckedKeywords && (
            <BulkActionsToolbar
              selectedCount={checkedKeywords.size}
              onClearSelection={handleClearSelection}
              onBulkDelete={handleBulkDelete}
              isDeleting={isBulkDeleting}
              t={t}
            />
          )}
        </AnimatePresence>

        {/* Select All Header */}
        {displayedKeywords.length > 0 && (
          <div className="flex items-center gap-2 px-1 py-1.5">
            <Checkbox
              checked={allDisplayedSelected}
              onCheckedChange={handleSelectAll}
              aria-label={t("select_all")}
              className="h-4 w-4 border-zinc-600 data-[state=checked]:bg-indigo-500 data-[state=checked]:border-indigo-500"
              {...(someDisplayedSelected
                ? { "data-state": "indeterminate" }
                : {})}
            />
            <span className="text-xs text-zinc-500">
              {allDisplayedSelected
                ? t("deselect_all")
                : someDisplayedSelected
                  ? t("select_all_page")
                  : t("select_all")}
            </span>
          </div>
        )}

        {/* Keyword cards */}
        <div
          className="max-h-[520px] overflow-y-auto pr-1 space-y-1.5"
          role="listbox"
          aria-label={t("keywords_rankings_table")}
        >
          {displayedKeywords.map((keyword, index) => {
            const isSelected = keyword.id === selectedKeywordId;
            const isChecked = checkedKeywords.has(keyword.id);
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
                    : isChecked
                      ? "border-indigo-500/30 bg-indigo-500/[0.03]"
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
                {/* Top row: Checkbox + Rank badge + Keyword info + Actions */}
                <div className="flex items-center gap-3">
                  {/* Checkbox */}
                  <Checkbox
                    checked={isChecked}
                    onCheckedChange={() => handleToggleKeyword(keyword.id)}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={t("select_keyword", { keyword: keyword.term })}
                    className="h-4 w-4 shrink-0 border-zinc-600 data-[state=checked]:bg-indigo-500 data-[state=checked]:border-indigo-500"
                  />

                  {/* Rank */}
                  <RankBadge rank={keyword.currentRank} t={t} />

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
                        <span className="inline-flex items-center gap-1 text-[11px] text-amber-500/80">
                          <Grid3X3 className="w-3 h-3" />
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
                    {/* Grid button: Configure if not set up, View if configured */}
                    {coverage === null ? (
                      // Not configured - show setup modal
                      <GeoGridSetup
                        keywordId={keyword.id}
                        keywordTerm={keyword.term}
                        defaultCenter={locationCenter}
                        onSetupComplete={() => {
                          onKeywordConfigured?.(keyword.id);
                          onSelectKeyword(keyword.id);
                          router.refresh();
                        }}
                        trigger={
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="h-7 w-7 text-amber-500 hover:text-amber-400"
                                onClick={(e) => e.stopPropagation()}
                                aria-label={t("configure_geo_grid")}
                              >
                                <Grid3X3 className="h-3.5 w-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="text-xs">
                              {t("configure_geo_grid")}
                            </TooltipContent>
                          </Tooltip>
                        }
                      />
                    ) : (
                      // Already configured - view geo-grid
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
                              onSelectKeyword(keyword.id);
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
                    )}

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
                  filteredKeywords.length,
                ),
                total: filteredKeywords.length,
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

        {/* Empty State for filtered results */}
        {filteredKeywords.length === 0 && keywords.length > 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Search className="w-8 h-8 text-zinc-600 mb-3" />
            <p className="text-sm text-zinc-500">{t("no_keywords_match")}</p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 text-xs"
              onClick={() => setFilters({ search: "", status: "all" })}
            >
              {t("clear_filters")}
            </Button>
          </div>
        )}

        {/* Single Delete Confirmation Dialog */}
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

        {/* Bulk Delete Confirmation Dialog */}
        <AlertDialog
          open={bulkDeleteConfirmOpen}
          onOpenChange={setBulkDeleteConfirmOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t("bulk_delete_title", { count: checkedKeywords.size })}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t("bulk_delete_confirm", { count: checkedKeywords.size })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  void confirmBulkDelete();
                }}
                className="bg-red-600 hover:bg-red-700"
              >
                {t("delete_selected")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}
