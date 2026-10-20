"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-list.tsx
// Renders the list of keyword rows, empty filter state, below-threshold note, and pagination

import { useTranslations } from "next-intl";
import { AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KeywordRow } from "./keyword-row";
import type { KeywordItem, RelevanceTag } from "./types";

const ITEMS_PER_PAGE = 10;

export interface KeywordListProps {
  filteredKeywords: KeywordItem[];
  paginatedKeywords: KeywordItem[];
  currentPage: number;
  totalPages: number;
  maxImpressions: number;
  showHidden: boolean;
  hiddenCount: number;
  hasBelowThreshold: boolean;
  getEffectiveTag: (kw: KeywordItem) => RelevanceTag | undefined;
  onPageChange: (updater: (p: number) => number) => void;
  onClearFilters: () => void;
  onClearHidden: () => void;
  onHideKeyword: (id: string) => void;
  onUnhideKeyword: (id: string) => void;
  onTagChange: (id: string, tag: RelevanceTag) => void;
  t: ReturnType<typeof useTranslations>;
}

export function KeywordList({
  filteredKeywords,
  paginatedKeywords,
  currentPage,
  totalPages,
  maxImpressions,
  showHidden,
  hiddenCount,
  hasBelowThreshold,
  getEffectiveTag,
  onPageChange,
  onClearFilters,
  onClearHidden,
  onHideKeyword,
  onUnhideKeyword,
  onTagChange,
  t,
}: KeywordListProps): React.JSX.Element {
  if (filteredKeywords.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="w-12 h-12 mx-auto rounded-full bg-zinc-800 flex items-center justify-center mb-3">
          <Filter className="w-6 h-6 text-zinc-500" />
        </div>
        <p className="text-sm text-zinc-500">{t("no_keywords_match")}</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={onClearFilters}
        >
          {t("clear_filters")}
        </Button>
      </div>
    );
  }

  return (
    <>
      {showHidden && (
        <div className="flex items-center justify-between mb-3 p-2 bg-zinc-800/40 rounded-lg">
          <span className="text-xs text-zinc-400">
            {t("showing_hidden_keywords", { count: hiddenCount })}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs text-zinc-400 hover:text-white"
            onClick={onClearHidden}
          >
            {t("unhide_all")}
          </Button>
        </div>
      )}

      <AnimatePresence mode="popLayout">
        <div className="space-y-1">
          {paginatedKeywords.map((kw, index) => (
            <KeywordRow
              key={kw.id}
              keyword={kw.keyword}
              keywordId={kw.id}
              impressions={kw.impressions}
              percentage={kw.percentage}
              rank={kw.rank}
              index={index}
              maxImpressions={maxImpressions}
              relevance={getEffectiveTag(kw)}
              isBelowThreshold={kw.isBelowThreshold}
              onHide={showHidden ? onUnhideKeyword : onHideKeyword}
              onTagChange={onTagChange}
              t={t}
            />
          ))}
        </div>
      </AnimatePresence>

      {/* One-line note when below-threshold (< 15) keywords exist in data */}
      {hasBelowThreshold && (
        <p className="text-xs text-zinc-500 text-center pt-3 pb-1">
          {t("search_keywords_below_threshold_note")}
        </p>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-zinc-800/50">
          <span className="text-[11px] text-zinc-600 font-medium">
            {t("showing_keywords", {
              start: currentPage * ITEMS_PER_PAGE + 1,
              end: Math.min(
                (currentPage + 1) * ITEMS_PER_PAGE,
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
              onClick={() => onPageChange((p) => p - 1)}
              disabled={currentPage === 0}
              aria-label={t("previous_page")}
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </Button>
            <span className="text-xs text-zinc-500 px-2 tabular-nums">
              {currentPage + 1} / {totalPages}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-zinc-500 hover:text-white"
              onClick={() => onPageChange((p) => p + 1)}
              disabled={currentPage >= totalPages - 1}
              aria-label={t("next_page")}
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
