"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/search-keywords-card.tsx
// Displays search keywords that customers used to find the business

import { useTranslations, useLocale } from "next-intl";
import { Search, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconChip } from "@/components/ui/icon-chip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { KeywordProfileTexts } from "@/app/data/keyword-profile-texts";
import { formatCount } from "@/lib/insights/format";

import { useSearchKeywords } from "./keywords/use-search-keywords";
import { SearchKeywordsSkeleton } from "./keywords/keyword-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { KeywordFilters } from "./keywords/keyword-filters";
import { KeywordMonthPicker } from "./keywords/keyword-month-picker";
import { KeywordList } from "./keywords/keyword-list";
import { HideKeywordDialog } from "./keywords/hide-keyword-dialog";

interface SearchKeywordsCardProps {
  locationId: string;
  locationName?: string;
  categories?: string[];
  places?: string[];
  profileTexts: KeywordProfileTexts;
  className?: string;
}

export function SearchKeywordsCard({
  locationId,
  locationName,
  categories,
  places,
  profileTexts,
  className,
}: SearchKeywordsCardProps): React.JSX.Element {
  const tIntl = useTranslations("insights");
  // Child components take a plain (key, values) translator.
  const t = (key: string, options?: Record<string, unknown>): string =>
    tIntl(key as never, options as never);
  const locale = useLocale();

  const {
    data,
    isLoading,
    error,
    setError,
    selectedMonth,
    setSelectedMonth,
    currentPage,
    setCurrentPage,
    tagFilter,
    setTagFilter,
    showHidden,
    setShowHidden,
    hideDialogOpen,
    setHideDialogOpen,
    keywordToHide,
    hasData,
    hasError,
    filteredKeywords,
    paginatedKeywords,
    totalPages,
    maxImpressions,
    relevanceCounts,
    hasBelowThreshold,
    getEffectiveTag,
    handleHideKeyword,
    confirmHideKeyword,
    handleUnhideKeyword,
    handleTagChange,
    handleClearHidden,
  } = useSearchKeywords({
    locationId,
    locationName,
    categories,
    places,
    failedLoadMsg: t("failed_load_keywords"),
    t,
  });

  if (isLoading) return <SearchKeywordsSkeleton t={t} />;

  if (hasError) {
    return (
      <Card className={className}>
        <EmptyState
          icon={Search}
          title={error ?? t("failed_load_keywords")}
          className="py-8"
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedMonth(null);
                setError(null);
              }}
            >
              {t("try_again")}
            </Button>
          }
        />
      </Card>
    );
  }

  const hasKeywords = hasData && data !== null && data.keywords.length > 0;

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="border-b">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IconChip icon={Search} tone="info" />
            <div>
              <CardTitle className="text-base">
                {t("search_keywords")}
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t("search_keywords_calendar_month_note")}
              </p>
            </div>
          </div>
          <KeywordMonthPicker
            selectedMonth={selectedMonth}
            onChange={setSelectedMonth}
            locale={locale}
            t={t}
          />
        </div>
      </CardHeader>

      {hasData && data !== null && data.keywordCount > 0 && (
        <div className="px-6 py-5 border-b">
          <div className="grid grid-cols-2 gap-3">
            <Card size="compact" className="p-3.5">
              <div className="flex items-center gap-2 mb-1">
                <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-2xs uppercase tracking-wider text-muted-foreground font-medium">
                  {t("total_impressions")}
                </span>
              </div>
              <div className="text-2xl font-bold text-foreground tabular-nums">
                {formatCount(data.totalImpressions, locale)}
              </div>
            </Card>
            <Card size="compact" className="p-3.5">
              <div className="flex items-center gap-2 mb-1">
                <Search className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-2xs uppercase tracking-wider text-muted-foreground font-medium">
                  {t("unique_keywords")}
                </span>
              </div>
              <div className="text-2xl font-bold text-foreground tabular-nums">
                {data.keywordCount}
              </div>
            </Card>
          </div>

          <KeywordFilters
            tagFilter={tagFilter}
            showHidden={showHidden}
            relevanceCounts={relevanceCounts}
            onFilterChange={setTagFilter}
            onShowHiddenChange={setShowHidden}
            t={t}
          />
        </div>
      )}

      <CardContent className="p-4 flex-1 min-h-0">
        {!hasKeywords ? (
          <EmptyState
            icon={Search}
            title={t("no_search_keywords")}
            description={t("no_search_keywords_desc")}
            className="py-8"
          />
        ) : (
          <KeywordList
            addHref={`/dashboard/locations/${locationId}/profile#description`}
            profileTexts={{ ...profileTexts, categories: categories ?? [] }}
            filteredKeywords={filteredKeywords}
            paginatedKeywords={paginatedKeywords}
            currentPage={currentPage}
            totalPages={totalPages}
            maxImpressions={maxImpressions}
            showHidden={showHidden}
            hiddenCount={relevanceCounts.hidden}
            hasBelowThreshold={hasBelowThreshold}
            getEffectiveTag={getEffectiveTag}
            onPageChange={setCurrentPage}
            onClearFilters={() => {
              setTagFilter("all");
              setShowHidden(false);
            }}
            onClearHidden={handleClearHidden}
            onHideKeyword={handleHideKeyword}
            onUnhideKeyword={handleUnhideKeyword}
            onTagChange={handleTagChange}
            t={tIntl}
          />
        )}
      </CardContent>

      <HideKeywordDialog
        open={hideDialogOpen}
        onOpenChange={setHideDialogOpen}
        keywordName={keywordToHide?.keyword ?? ""}
        onConfirm={confirmHideKeyword}
        t={t}
      />
    </Card>
  );
}
