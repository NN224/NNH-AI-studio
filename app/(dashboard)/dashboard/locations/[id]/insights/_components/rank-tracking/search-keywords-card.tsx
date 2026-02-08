"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/search-keywords-card.tsx
// Displays search keywords that customers used to find the business

import { useState, useEffect, useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion } from "framer-motion";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getBcp47Locale } from "@/lib/i18n/locale";
import {
  getSearchKeywordsAction,
  type SearchKeywordsActionResult,
} from "@/app/actions/insights";
import { logError } from "@/lib/logger/newrelic";

// ============================================================================
// Types
// ============================================================================

interface SearchKeywordsCardProps {
  locationId: string;
  variant?: "card" | "embedded";
  className?: string;
}

// ============================================================================
// Constants
// ============================================================================

const ITEMS_PER_PAGE = 10;

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Format month string (e.g., "2024-01") to localized display
 */
function formatMonth(monthStr: string, locale: string): string {
  const [year, month] = monthStr.split("-").map(Number);
  const date = new Date(year, month - 1, 1);

  const bcp47Locale = getBcp47Locale(locale);

  return date.toLocaleDateString(bcp47Locale, {
    month: "long",
    year: "numeric",
  });
}

/**
 * Get month options for the selector with localized labels
 */
function getMonthOptions(locale: string): Array<{
  year: number;
  month: number;
  label: string;
}> {
  const options: Array<{ year: number; month: number; label: string }> = [];
  const now = new Date();

  const bcp47Locale = getBcp47Locale(locale);

  // Last 6 months (excluding current month which usually has incomplete data)
  for (let i = 1; i <= 6; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    options.push({
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      label: date.toLocaleDateString(bcp47Locale, {
        month: "long",
        year: "numeric",
      }),
    });
  }

  return options;
}

// ============================================================================
// Keyword Row Component
// ============================================================================

function KeywordRow({
  keyword,
  impressions,
  percentage,
  rank,
  index,
  maxImpressions,
}: {
  keyword: string;
  impressions: number;
  percentage: number;
  rank: number;
  index: number;
  maxImpressions: number;
}): React.JSX.Element {
  const barWidth =
    maxImpressions > 0 ? (impressions / maxImpressions) * 100 : 0;
  const delay = Math.min(index * 0.03, 0.3);

  // Rank badge color
  const rankColor =
    rank <= 3
      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
      : rank <= 10
        ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
        : "bg-zinc-700/50 text-zinc-400 border-zinc-600/30";

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, delay }}
      className="flex items-center gap-4 py-3 border-b border-zinc-800/50 last:border-0"
    >
      {/* Rank Badge */}
      <Badge
        variant="outline"
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center p-0",
          rankColor,
        )}
      >
        {rank}
      </Badge>

      {/* Keyword and Bar */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm font-medium truncate pr-2" title={keyword}>
            {keyword}
          </span>
          <span className="text-sm text-zinc-400 shrink-0">
            {impressions.toLocaleString()}
          </span>
        </div>
        <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${barWidth}%` }}
            transition={{ duration: 0.5, delay, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Percentage */}
      <span className="text-xs text-zinc-500 w-12 text-right">
        {percentage}%
      </span>
    </motion.div>
  );
}

// ============================================================================
// Loading Skeleton
// ============================================================================

function SearchKeywordsSkeleton(): React.JSX.Element {
  return (
    <Card aria-busy="true" aria-label="Loading search keywords">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="w-10 h-10 rounded-lg" />
            <div>
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-24 mt-1" />
            </div>
          </div>
          <Skeleton className="h-8 w-32" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="w-8 h-8 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-1.5 w-full" />
              </div>
              <Skeleton className="h-4 w-12" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Empty State
// ============================================================================

function EmptyState(): React.JSX.Element {
  const t = useTranslations("insights");

  return (
    <div className="text-center py-8">
      <div className="w-12 h-12 mx-auto rounded-full bg-zinc-800 flex items-center justify-center mb-3">
        <Search className="w-6 h-6 text-zinc-500" />
      </div>
      <p className="text-sm text-zinc-500">{t("no_search_keywords")}</p>
      <p className="text-xs text-zinc-600 mt-1">
        {t("no_search_keywords_desc")}
      </p>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function SearchKeywordsCard({
  locationId,
  variant = "card",
  className,
}: SearchKeywordsCardProps): React.JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale(); // "en" or "ar"
  const isEmbedded = variant === "embedded";
  const Wrapper = isEmbedded ? "div" : Card;
  const Header = isEmbedded ? "div" : CardHeader;
  const Content = isEmbedded ? "div" : CardContent;
  const [data, setData] = useState<SearchKeywordsActionResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState<{
    year: number;
    month: number;
  } | null>(null);

  const hasData = data !== null && data !== undefined;
  const hasError = error !== null && error !== undefined && error !== "";

  const monthOptions = useMemo(
    (): Array<{ year: number; month: number; label: string }> =>
      getMonthOptions(locale),
    [locale],
  );
  const failedLoadMsg = useMemo((): string => t("failed_load_keywords"), [t]);

  // Fetch keywords data
  useEffect((): (() => void) => {
    let mounted = true;
    let fetchId = Date.now(); // Sequence token to invalidate stale requests
    const currentFetchId = fetchId;

    async function fetchKeywords(): Promise<void> {
      setIsLoading(true);
      setError(null);

      try {
        const result = await getSearchKeywordsAction({
          locationId,
          year: selectedMonth?.year,
          month: selectedMonth?.month,
        });

        // Check if component is mounted AND this is still the latest request
        if (!mounted || fetchId !== currentFetchId) return;

        if (
          result.success &&
          result.data !== null &&
          result.data !== undefined
        ) {
          setData(result.data);
          setCurrentPage(0); // Reset to first page
        } else {
          setError(result.error ?? failedLoadMsg);
        }
      } catch (err) {
        if (!mounted || fetchId !== currentFetchId) return;
        logError("[SearchKeywords] Error:", err);
        setError(err instanceof Error ? err.message : failedLoadMsg);
      } finally {
        if (mounted && fetchId === currentFetchId) {
          setIsLoading(false);
        }
      }
    }

    void fetchKeywords();

    return () => {
      mounted = false;
      fetchId = 0; // Invalidate this request on cleanup
    };
  }, [locationId, selectedMonth, failedLoadMsg]);

  // Pagination
  const totalPages = hasData
    ? Math.ceil(data.keywords.length / ITEMS_PER_PAGE)
    : 0;
  const paginatedKeywords =
    useMemo((): SearchKeywordsActionResult["keywords"] => {
      if (!hasData) return [];
      const start = currentPage * ITEMS_PER_PAGE;
      return data.keywords.slice(start, start + ITEMS_PER_PAGE);
    }, [hasData, data, currentPage]);

  // Max impressions for bar scaling
  const maxImpressions =
    data?.keywords.reduce(
      (max, keyword) => Math.max(max, keyword.impressions),
      0,
    ) ?? 0;

  if (isLoading) {
    return <SearchKeywordsSkeleton />;
  }

  if (hasError) {
    return (
      <Wrapper className={cn(isEmbedded ? "" : "", className)}>
        <Content className={cn("py-8 text-center", isEmbedded ? "px-0" : "")}>
          <Search className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
          <p className="text-sm text-zinc-400">{error}</p>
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
      {/* Header */}
      <Header
        className={cn(
          "border-b border-zinc-800",
          isEmbedded ? "px-0 pb-4 border-zinc-800/50" : "",
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
              <Search className="w-5 h-5 text-white" />
            </div>
            <div>
              <CardTitle className="text-base">
                {t("search_keywords")}
              </CardTitle>
              <p className="text-xs text-zinc-500 mt-0.5">
                {hasData ? formatMonth(data.month, locale) : ""}
              </p>
            </div>
          </div>

          {/* Month Selector */}
          <select
            className="text-sm bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            aria-label={t("select_month")}
            value={
              selectedMonth !== null
                ? `${selectedMonth.year}-${selectedMonth.month}`
                : ""
            }
            onChange={(e) => {
              if (e.target.value !== "") {
                const [year, month] = e.target.value.split("-").map(Number);
                setSelectedMonth({ year, month });
              } else {
                setSelectedMonth(null);
              }
            }}
          >
            <option value="">{t("previous_month")}</option>
            {monthOptions.map((opt) => (
              <option
                key={`${opt.year}-${opt.month}`}
                value={`${opt.year}-${opt.month}`}
              >
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </Header>

      {/* Stats Summary */}
      {hasData && data.keywordCount > 0 && (
        <div
          className={cn(
            "py-4 bg-zinc-900/50 border-b border-zinc-800 grid grid-cols-2 gap-4",
            isEmbedded ? "px-0" : "px-6",
          )}
        >
          <div>
            <div className="text-2xl font-bold text-white">
              {data.totalImpressions.toLocaleString()}
            </div>
            <div className="text-xs text-zinc-500">
              {t("total_impressions")}
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-white">
              {data.keywordCount}
            </div>
            <div className="text-xs text-zinc-500">{t("unique_keywords")}</div>
          </div>
        </div>
      )}

      {/* Keywords List */}
      <Content className={cn("p-6 flex-1 min-h-0", isEmbedded ? "px-0" : "")}>
        {!hasData || data.keywords.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="space-y-0">
              {paginatedKeywords.map((kw, index) => (
                <KeywordRow
                  key={kw.id}
                  keyword={kw.keyword}
                  impressions={kw.impressions}
                  percentage={kw.percentage}
                  rank={kw.rank}
                  index={index}
                  maxImpressions={maxImpressions}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-zinc-800">
                <span className="text-xs text-zinc-500">
                  {t("showing_keywords", {
                    start: currentPage * ITEMS_PER_PAGE + 1,
                    end: Math.min(
                      (currentPage + 1) * ITEMS_PER_PAGE,
                      data.keywordCount,
                    ),
                    total: data.keywordCount,
                  })}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => p - 1)}
                    disabled={currentPage === 0}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="text-sm text-zinc-400">
                    {currentPage + 1} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => p + 1)}
                    disabled={currentPage >= totalPages - 1}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Content>
    </Wrapper>
  );
}
