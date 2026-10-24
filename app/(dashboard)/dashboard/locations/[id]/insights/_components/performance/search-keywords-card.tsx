"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/search-keywords-card.tsx
// Displays search keywords that customers used to find the business

import { useTranslations, useLocale } from "next-intl";
import { Search, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
  variant?: "card" | "embedded";
  className?: string;
}

export function SearchKeywordsCard({
  locationId,
  locationName,
  categories,
  variant = "card",
  className,
}: SearchKeywordsCardProps): React.JSX.Element {
  const tIntl = useTranslations("insights");
  // Child components take a plain (key, values) translator.
  const t = (key: string, options?: Record<string, unknown>): string =>
    tIntl(key as never, options as never);
  const locale = useLocale();
  const isEmbedded = variant === "embedded";
  const Wrapper = isEmbedded ? "div" : Card;
  const Header = isEmbedded ? "div" : CardHeader;
  const Content = isEmbedded ? "div" : CardContent;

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
    failedLoadMsg: t("failed_load_keywords"),
    t,
  });

  if (isLoading) return <SearchKeywordsSkeleton t={t} />;

  if (hasError) {
    return (
      <Wrapper className={cn(isEmbedded ? "" : "", className)}>
        <Content className={cn("py-8 text-center", isEmbedded ? "px-0" : "")}>
          <Search className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-ui-7">{error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setSelectedMonth(null);
              setError(null);
            }}
          >
            {t("try_again")}
          </Button>
        </Content>
      </Wrapper>
    );
  }

  return (
    <Wrapper className={cn(isEmbedded ? "" : "overflow-hidden", className)}>
      <Header
        className={cn(
          "border-b border-ui-3",
          isEmbedded ? "px-0 pb-4 border-ui-3/50" : "",
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
              <Search className="w-5 h-5 text-ui-12" />
            </div>
            <div>
              <CardTitle className="text-base">
                {t("search_keywords")}
              </CardTitle>
              <p className="text-xs text-ui-6 mt-0.5">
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
      </Header>

      {hasData && data !== null && data.keywordCount > 0 && (
        <div
          className={cn(
            "py-5 border-b border-ui-3/60",
            isEmbedded ? "px-0" : "px-6",
          )}
        >
          <div className="grid grid-cols-2 gap-3">
            <Card size="compact" className="p-3.5">
              <div className="flex items-center gap-2 mb-1">
                <Eye className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-2xs uppercase tracking-wider text-ui-6 font-medium">
                  {t("total_impressions")}
                </span>
              </div>
              <div className="text-2xl font-bold text-ui-12 tabular-nums">
                {data.totalImpressions.toLocaleString()}
              </div>
            </Card>
            <Card size="compact" className="p-3.5">
              <div className="flex items-center gap-2 mb-1">
                <Search className="w-3.5 h-3.5 text-purple-400" />
                <span className="text-2xs uppercase tracking-wider text-ui-6 font-medium">
                  {t("unique_keywords")}
                </span>
              </div>
              <div className="text-2xl font-bold text-ui-12 tabular-nums">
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

      <Content className={cn("p-4 flex-1 min-h-0", isEmbedded ? "px-0" : "")}>
        {!hasData || data === null || data.keywords.length === 0 ? (
          <EmptyState
            icon={Search}
            title={t("no_search_keywords")}
            description={t("no_search_keywords_desc")}
            className="py-8"
          />
        ) : (
          <KeywordList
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
      </Content>

      <HideKeywordDialog
        open={hideDialogOpen}
        onOpenChange={setHideDialogOpen}
        keywordName={keywordToHide?.keyword ?? ""}
        onConfirm={confirmHideKeyword}
        t={t}
      />
    </Wrapper>
  );
}
