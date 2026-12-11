"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-list.tsx
// Renders the list of keyword rows, empty filter state, below-threshold note, and pagination

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  matchSearchTerms,
  type ProfileTexts,
} from "@/lib/insights/match-search-terms";
import { KeywordRow } from "./keyword-row";
import type { RelevanceTag } from "@/lib/insights/keyword-relevance";
import type { KeywordItem } from "./types";

const ITEMS_PER_PAGE = 10;

interface KeywordListProps {
  /** Profile editor link for adding a missing term, and the texts terms are matched against. */
  addHref: string;
  profileTexts: ProfileTexts;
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
  addHref,
  profileTexts,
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
  const matches = useMemo(
    () => matchSearchTerms(paginatedKeywords, profileTexts),
    [paginatedKeywords, profileTexts],
  );
  if (filteredKeywords.length === 0) {
    return (
      <EmptyState
        icon={Filter}
        title={t("no_keywords_match")}
        className="py-8"
        actions={
          <Button variant="outline" size="sm" onClick={onClearFilters}>
            {t("clear_filters")}
          </Button>
        }
      />
    );
  }

  return (
    <>
      {showHidden && (
        <div className="flex items-center justify-between mb-3 p-2 bg-muted rounded-lg">
          <span className="text-xs text-muted-foreground">
            {t("showing_hidden_keywords", { count: hiddenCount })}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs"
            onClick={onClearHidden}
          >
            {t("unhide_all")}
          </Button>
        </div>
      )}

      <AnimatePresence mode="popLayout">
        <div className="space-y-1">
          {paginatedKeywords.map((kw, index) => {
            const tag = getEffectiveTag(kw);
            // The venue's own name, competitor and irrelevant terms (and hidden ones) get no "add" suggestion.
            const suggest =
              !showHidden &&
              tag !== "brand" &&
              tag !== "competitor" &&
              tag !== "irrelevant";
            return (
              <KeywordRow
                key={kw.id}
                keyword={kw.keyword}
                keywordId={kw.id}
                impressions={kw.impressions}
                percentage={kw.percentage}
                rank={kw.rank}
                index={index}
                maxImpressions={maxImpressions}
                relevance={tag}
                isBelowThreshold={kw.isBelowThreshold}
                inProfile={matches[index].foundIn.length > 0}
                addHref={suggest ? addHref : null}
                onHide={showHidden ? onUnhideKeyword : onHideKeyword}
                onTagChange={onTagChange}
                t={t}
              />
            );
          })}
        </div>
      </AnimatePresence>

      {/* One-line note when below-threshold (< 15) keywords exist in data */}
      {hasBelowThreshold && (
        <p className="text-xs text-muted-foreground text-center pt-3 pb-1">
          {t("search_keywords_below_threshold_note")}
        </p>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 pt-4 border-t">
          <span className="text-caption text-muted-foreground font-medium">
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
              size="icon-xs"
              onClick={() => onPageChange((p) => p - 1)}
              disabled={currentPage === 0}
              aria-label={t("previous_page")}
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </Button>
            <span className="text-xs text-muted-foreground px-2 tabular-nums">
              {currentPage + 1} / {totalPages}
            </span>
            <Button
              variant="ghost"
              size="icon-xs"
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
