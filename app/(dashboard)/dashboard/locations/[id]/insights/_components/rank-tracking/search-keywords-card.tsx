"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/search-keywords-card.tsx
// Displays search keywords that customers used to find the business

import { useState, useEffect, useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion } from "framer-motion";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  MapPin,
  TrendingUp,
  Eye,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { getBcp47Locale } from "@/lib/i18n/locale";
import {
  getSearchKeywordsAction,
  type SearchKeywordsActionResult,
} from "@/app/actions/insights";
import { logError } from "@/lib/logger";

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

const RELEVANCE_CONFIG = {
  relevant: {
    bar: "from-emerald-500 to-teal-400",
    bg: "bg-emerald-500/5",
    border: "border-emerald-500/10",
    icon: TrendingUp,
    iconColor: "text-emerald-400",
    rankBg: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  },
  location: {
    bar: "from-amber-500 to-yellow-400",
    bg: "bg-amber-500/5",
    border: "border-amber-500/10",
    icon: MapPin,
    iconColor: "text-amber-400",
    rankBg: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  },
  irrelevant: {
    bar: "from-red-500/50 to-red-400/50",
    bg: "bg-red-500/5",
    border: "border-red-500/10",
    icon: AlertTriangle,
    iconColor: "text-red-400",
    rankBg: "bg-red-500/15 text-red-400 border-red-500/20",
  },
  default: {
    bar: "from-indigo-500 to-purple-400",
    bg: "",
    border: "border-transparent",
    icon: null,
    iconColor: "",
    rankBg: "bg-indigo-500/15 text-indigo-400 border-indigo-500/20",
  },
} as const;

function KeywordRow({
  keyword,
  impressions,
  percentage,
  rank,
  index,
  maxImpressions,
  relevance,
  t,
}: {
  keyword: string;
  impressions: number;
  percentage: number;
  rank: number;
  index: number;
  maxImpressions: number;
  relevance?: "relevant" | "location" | "irrelevant";
  t: ReturnType<typeof useTranslations>;
}): React.JSX.Element {
  const barWidth =
    maxImpressions > 0 ? (impressions / maxImpressions) * 100 : 0;
  const delay = Math.min(index * 0.03, 0.3);

  const config =
    relevance !== undefined
      ? RELEVANCE_CONFIG[relevance]
      : RELEVANCE_CONFIG.default;
  const Icon = config.icon;

  const tooltipText =
    relevance === "relevant"
      ? t("keyword_relevant")
      : relevance === "location"
        ? t("keyword_location")
        : relevance === "irrelevant"
          ? t("keyword_irrelevant")
          : undefined;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay }}
      className={cn(
        "group relative flex items-center gap-3 p-3 rounded-xl transition-colors",
        config.bg,
        relevance === "irrelevant" && "opacity-50 hover:opacity-80",
        relevance !== "irrelevant" && "hover:bg-zinc-800/40",
      )}
    >
      {/* Rank Number */}
      <div
        className={cn(
          "w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border",
          config.rankBg,
        )}
      >
        {rank}
      </div>

      {/* Keyword Info */}
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={cn(
                "text-sm font-medium truncate",
                relevance === "irrelevant" ? "text-zinc-500" : "text-zinc-100",
              )}
              title={keyword}
            >
              {keyword}
            </span>
            {Icon !== null && tooltipText !== undefined && (
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Icon
                      className={cn("w-3.5 h-3.5 shrink-0", config.iconColor)}
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    {tooltipText}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm font-semibold text-zinc-300 tabular-nums">
              {impressions.toLocaleString()}
            </span>
            <span className="text-[10px] text-zinc-600 font-medium w-8 text-right tabular-nums">
              {percentage}%
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-zinc-800/80 rounded-full overflow-hidden">
          <motion.div
            className={cn("h-full bg-gradient-to-r rounded-full", config.bar)}
            initial={{ width: 0 }}
            animate={{ width: `${barWidth}%` }}
            transition={{ duration: 0.6, delay: delay + 0.1, ease: "easeOut" }}
          />
        </div>
      </div>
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

  // Relevance counts
  const relevanceCounts = useMemo(() => {
    if (!hasData)
      return { relevant: 0, location: 0, irrelevant: 0, unclassified: 0 };
    return data.keywords.reduce(
      (acc, kw) => {
        if (kw.relevance === "relevant") acc.relevant++;
        else if (kw.relevance === "location") acc.location++;
        else if (kw.relevance === "irrelevant") acc.irrelevant++;
        else acc.unclassified++;
        return acc;
      },
      { relevant: 0, location: 0, irrelevant: 0, unclassified: 0 },
    );
  }, [hasData, data]);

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
            "py-5 border-b border-zinc-800/60",
            isEmbedded ? "px-0" : "px-6",
          )}
        >
          {/* Stat Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-zinc-800/40 rounded-xl p-3.5 border border-zinc-700/30">
              <div className="flex items-center gap-2 mb-1">
                <Eye className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">
                  {t("total_impressions")}
                </span>
              </div>
              <div className="text-2xl font-bold text-white tabular-nums">
                {data.totalImpressions.toLocaleString()}
              </div>
            </div>
            <div className="bg-zinc-800/40 rounded-xl p-3.5 border border-zinc-700/30">
              <div className="flex items-center gap-2 mb-1">
                <Search className="w-3.5 h-3.5 text-purple-400" />
                <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">
                  {t("unique_keywords")}
                </span>
              </div>
              <div className="text-2xl font-bold text-white tabular-nums">
                {data.keywordCount}
              </div>
            </div>
          </div>

          {/* Relevance Legend with counts */}
          <div className="flex items-center gap-3 mt-4 flex-wrap">
            {relevanceCounts.relevant > 0 && (
              <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/15 rounded-lg px-2.5 py-1">
                <TrendingUp className="w-3 h-3 text-emerald-400" />
                <span className="text-[11px] text-emerald-300 font-medium">
                  {t("keyword_relevant")}
                </span>
                <span className="text-[10px] text-emerald-400/60 font-mono">
                  {relevanceCounts.relevant}
                </span>
              </div>
            )}
            {relevanceCounts.location > 0 && (
              <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/15 rounded-lg px-2.5 py-1">
                <MapPin className="w-3 h-3 text-amber-400" />
                <span className="text-[11px] text-amber-300 font-medium">
                  {t("keyword_location")}
                </span>
                <span className="text-[10px] text-amber-400/60 font-mono">
                  {relevanceCounts.location}
                </span>
              </div>
            )}
            {relevanceCounts.irrelevant > 0 && (
              <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/15 rounded-lg px-2.5 py-1">
                <AlertTriangle className="w-3 h-3 text-red-400" />
                <span className="text-[11px] text-red-300 font-medium">
                  {t("keyword_irrelevant")}
                </span>
                <span className="text-[10px] text-red-400/60 font-mono">
                  {relevanceCounts.irrelevant}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Keywords List */}
      <Content className={cn("p-4 flex-1 min-h-0", isEmbedded ? "px-0" : "")}>
        {!hasData || data.keywords.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="space-y-1">
              {paginatedKeywords.map((kw, index) => (
                <KeywordRow
                  key={kw.id}
                  keyword={kw.keyword}
                  impressions={kw.impressions}
                  percentage={kw.percentage}
                  rank={kw.rank}
                  index={index}
                  maxImpressions={maxImpressions}
                  relevance={kw.relevance}
                  t={t}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-zinc-800/50">
                <span className="text-[11px] text-zinc-600 font-medium">
                  {t("showing_keywords", {
                    start: currentPage * ITEMS_PER_PAGE + 1,
                    end: Math.min(
                      (currentPage + 1) * ITEMS_PER_PAGE,
                      data.keywordCount,
                    ),
                    total: data.keywordCount,
                  })}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 text-zinc-500 hover:text-white"
                    onClick={() => setCurrentPage((p) => p - 1)}
                    disabled={currentPage === 0}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="text-xs text-zinc-500 px-2 tabular-nums">
                    {currentPage + 1} / {totalPages}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 text-zinc-500 hover:text-white"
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
