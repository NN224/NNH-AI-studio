"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/search-keywords-card.tsx
// Displays search keywords that customers used to find the business

import { useState, useEffect, useMemo, useCallback } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  MapPin,
  TrendingUp,
  Eye,
  EyeOff,
  Filter,
  Tag,
  Check,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  locationName?: string;
  categories?: string[];
  variant?: "card" | "embedded";
  className?: string;
}

// ============================================================================
// Constants
// ============================================================================

const ITEMS_PER_PAGE = 10;

/** Relevance tag types */
type RelevanceTag = "relevant" | "location" | "irrelevant" | "competitor";

/** Storage key for keyword preferences */
const KEYWORD_PREFS_KEY = "search-keyword-preferences";

// ============================================================================
// Keyword Preferences (localStorage persistence)
// ============================================================================

interface KeywordPreferences {
  /** Keywords hidden by the user */
  hiddenKeywords: Set<string>;
  /** User-overridden tags for keywords */
  tagOverrides: Map<string, RelevanceTag>;
}

/**
 * Load keyword preferences from localStorage
 */
function loadKeywordPreferences(locationId: string): KeywordPreferences {
  try {
    if (typeof window === "undefined") {
      return { hiddenKeywords: new Set(), tagOverrides: new Map() };
    }
    const stored = localStorage.getItem(`${KEYWORD_PREFS_KEY}-${locationId}`);
    if (stored === null) {
      return { hiddenKeywords: new Set(), tagOverrides: new Map() };
    }
    const parsed = JSON.parse(stored) as {
      hiddenKeywords?: string[];
      tagOverrides?: [string, RelevanceTag][];
    };
    return {
      hiddenKeywords: new Set(parsed.hiddenKeywords ?? []),
      tagOverrides: new Map(parsed.tagOverrides ?? []),
    };
  } catch {
    return { hiddenKeywords: new Set(), tagOverrides: new Map() };
  }
}

/**
 * Save keyword preferences to localStorage
 */
function saveKeywordPreferences(
  locationId: string,
  prefs: KeywordPreferences,
): void {
  try {
    if (typeof window === "undefined") return;
    const data = {
      hiddenKeywords: Array.from(prefs.hiddenKeywords),
      tagOverrides: Array.from(prefs.tagOverrides.entries()),
    };
    localStorage.setItem(
      `${KEYWORD_PREFS_KEY}-${locationId}`,
      JSON.stringify(data),
    );
  } catch (err) {
    logError("[SearchKeywords] Failed to save preferences:", err);
  }
}

/** Filter options for keywords */
type TagFilter =
  | "all"
  | "relevant"
  | "location"
  | "irrelevant"
  | "competitor"
  | "hidden";

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Normalizes a word for matching (lowercased, trimmed)
 */
function normalizeWord(word: string): string {
  return word.toLowerCase().trim();
}

/** Stop words ignored during keyword-to-category/business matching */
const KEYWORD_STOP_WORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "from",
  "into",
  "during",
  "including",
  "until",
  "against",
  "among",
  "throughout",
  "despite",
  "towards",
  "upon",
  "concerning",
  "to",
  "in",
  "on",
  "by",
  "about",
  "like",
  "through",
  "over",
  "before",
  "between",
  "after",
  "since",
  "without",
  "under",
  "within",
  "along",
  "following",
  "across",
  "behind",
  "beyond",
  "plus",
  "except",
  "but",
  "up",
  "out",
  "around",
  "down",
  "off",
  "above",
  "near",
  "co",
  "llc",
  "ltd",
  "inc",
  "&",
  "-",
  "•",
]);

/**
 * Checks if two words match case-insensitively, handling singular/plural forms:
 * - exact match: "restaurant" === "restaurant"
 * - standard plural (+s / -s): "restaurants" vs "restaurant"
 * - es plural (+es / -es): "sandwiches" vs "sandwich"
 * - ies plural: "bakeries" vs "bakery"
 */
function wordsMatchSingularPlural(w1: string, w2: string): boolean {
  const a = normalizeWord(w1);
  const b = normalizeWord(w2);

  if (a === b) return true;
  if (a.length < 3 || b.length < 3) return false;

  // Check standard +s
  if (a + "s" === b || b + "s" === a) return true;

  // Check +es
  if (a + "es" === b || b + "es" === a) return true;

  // Check ies -> y (e.g. bakeries <-> bakery)
  if (a.endsWith("ies") && a.slice(0, -3) + "y" === b) return true;
  if (b.endsWith("ies") && b.slice(0, -3) + "y" === a) return true;

  return false;
}

/**
 * Extracts meaningful tokens (words >= 3 characters, non-stop-words)
 */
function extractMeaningfulWords(text: string): string[] {
  return text
    .split(/[\s,\-/&|•·]+/)
    .map(normalizeWord)
    .filter((w) => w.length >= 3 && !KEYWORD_STOP_WORDS.has(w));
}

/**
 * Checks if a keyword matches any word in the business name or categories (case-insensitive, singular/plural)
 */
function keywordMatchesBusinessOrCategories(
  keyword: string,
  businessName?: string,
  categories?: string[],
): boolean {
  const kwWords = extractMeaningfulWords(keyword);
  if (kwWords.length === 0) return false;

  const targetSources: string[] = [];
  if (businessName) targetSources.push(businessName);
  if (Array.isArray(categories)) {
    targetSources.push(...categories);
  }

  const targetWords = targetSources.flatMap(extractMeaningfulWords);

  for (const kwWord of kwWords) {
    for (const targetWord of targetWords) {
      if (wordsMatchSingularPlural(kwWord, targetWord)) {
        return true;
      }
    }
  }

  return false;
}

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
  const options: { year: number; month: number; label: string }[] = [];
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
    label: "keyword_relevant",
  },
  location: {
    bar: "from-amber-500 to-yellow-400",
    bg: "bg-amber-500/5",
    border: "border-amber-500/10",
    icon: MapPin,
    iconColor: "text-amber-400",
    rankBg: "bg-amber-500/15 text-amber-400 border-amber-500/20",
    label: "keyword_location",
  },
  irrelevant: {
    bar: "from-red-500/50 to-red-400/50",
    bg: "bg-red-500/5",
    border: "border-red-500/10",
    icon: AlertTriangle,
    iconColor: "text-red-400",
    rankBg: "bg-red-500/15 text-red-400 border-red-500/20",
    label: "keyword_irrelevant",
  },
  competitor: {
    bar: "from-purple-500 to-violet-400",
    bg: "bg-purple-500/5",
    border: "border-purple-500/10",
    icon: Eye,
    iconColor: "text-purple-400",
    rankBg: "bg-purple-500/15 text-purple-400 border-purple-500/20",
    label: "keyword_competitor",
  },
  default: {
    bar: "from-indigo-500 to-purple-400",
    bg: "",
    border: "border-transparent",
    icon: null,
    iconColor: "",
    rankBg: "bg-indigo-500/15 text-indigo-400 border-indigo-500/20",
    label: "",
  },
} as const;

function KeywordRow({
  keyword,
  keywordId,
  impressions,
  percentage,
  rank,
  index,
  maxImpressions,
  relevance,
  onHide,
  onTagChange,
  t,
}: {
  keyword: string;
  keywordId: string;
  impressions: number;
  percentage: number;
  rank: number;
  index: number;
  maxImpressions: number;
  relevance?: RelevanceTag;
  onHide: (keywordId: string) => void;
  onTagChange: (keywordId: string, tag: RelevanceTag) => void;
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
    relevance !== undefined && config.label !== ""
      ? t(config.label)
      : undefined;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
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
                    <span>
                      <Icon
                        className={cn("w-3.5 h-3.5 shrink-0", config.iconColor)}
                      />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    {tooltipText}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>

          {/* Right side: stats + actions */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm font-semibold text-zinc-300 tabular-nums">
              {impressions.toLocaleString()}
            </span>
            <span className="text-[10px] text-zinc-600 font-medium w-8 text-right tabular-nums">
              {percentage}%
            </span>

            {/* Actions - visible on hover */}
            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 ml-1">
              {/* Tag Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 text-zinc-500 hover:text-zinc-300"
                    aria-label={t("change_tag")}
                  >
                    <Tag className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem
                    onClick={() => {
                      onTagChange(keywordId, "relevant");
                    }}
                    className="gap-2"
                  >
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t("keyword_relevant")}</span>
                    {relevance === "relevant" && (
                      <Check className="w-3.5 h-3.5 ml-auto text-emerald-400" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onTagChange(keywordId, "location")}
                    className="gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t("keyword_location")}</span>
                    {relevance === "location" && (
                      <Check className="w-3.5 h-3.5 ml-auto text-amber-400" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      onTagChange(keywordId, "competitor");
                    }}
                    className="gap-2"
                  >
                    <Eye className="w-3.5 h-3.5 text-purple-400" />
                    <span>{t("keyword_competitor")}</span>
                    {relevance === "competitor" && (
                      <Check className="w-3.5 h-3.5 ml-auto text-purple-400" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      onTagChange(keywordId, "irrelevant");
                    }}
                    className="gap-2"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                    <span>{t("keyword_irrelevant")}</span>
                    {relevance === "irrelevant" && (
                      <Check className="w-3.5 h-3.5 ml-auto text-red-400" />
                    )}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Hide Button */}
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 text-zinc-500 hover:text-red-400"
                      onClick={() => onHide(keywordId)}
                      aria-label={t("hide_keyword")}
                    >
                      <EyeOff className="w-3 h-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    {t("hide_keyword")}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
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
  locationName,
  categories,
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

  // Keyword preferences (persisted to localStorage)
  const [preferences, setPreferences] = useState<KeywordPreferences>(() =>
    loadKeywordPreferences(locationId),
  );

  // Filter state
  const [tagFilter, setTagFilter] = useState<TagFilter>("all");
  const [showHidden, setShowHidden] = useState(false);

  // Confirmation dialog for hiding
  const [hideDialogOpen, setHideDialogOpen] = useState(false);
  const [keywordToHide, setKeywordToHide] = useState<{
    id: string;
    keyword: string;
  } | null>(null);

  const hasData = data !== null && data !== undefined;
  const hasError = error !== null && error !== undefined && error !== "";

  // Reload preferences when locationId changes
  useEffect(() => {
    setPreferences(loadKeywordPreferences(locationId));
  }, [locationId]);

  // Handle hide keyword
  const handleHideKeyword = useCallback(
    (keywordId: string) => {
      const kw = data?.keywords.find((k) => k.id === keywordId);
      if (kw !== undefined) {
        setKeywordToHide({ id: keywordId, keyword: kw.keyword });
        setHideDialogOpen(true);
      }
    },
    [data],
  );

  // Confirm hide keyword
  const confirmHideKeyword = useCallback(() => {
    if (keywordToHide === null) return;

    const newPrefs: KeywordPreferences = {
      hiddenKeywords: new Set(preferences.hiddenKeywords).add(keywordToHide.id),
      tagOverrides: preferences.tagOverrides,
    };
    setPreferences(newPrefs);
    saveKeywordPreferences(locationId, newPrefs);
    toast.success(t("keyword_hidden"));
    setHideDialogOpen(false);
    setKeywordToHide(null);
  }, [keywordToHide, preferences, locationId, t]);

  // Unhide keyword
  const handleUnhideKeyword = useCallback(
    (keywordId: string) => {
      const newHidden = new Set(preferences.hiddenKeywords);
      newHidden.delete(keywordId);
      const newPrefs: KeywordPreferences = {
        hiddenKeywords: newHidden,
        tagOverrides: preferences.tagOverrides,
      };
      setPreferences(newPrefs);
      saveKeywordPreferences(locationId, newPrefs);
      toast.success(t("keyword_unhidden"));
    },
    [preferences, locationId, t],
  );

  // Handle tag change
  const handleTagChange = useCallback(
    (keywordId: string, tag: RelevanceTag) => {
      const newOverrides = new Map(preferences.tagOverrides);
      newOverrides.set(keywordId, tag);
      const newPrefs: KeywordPreferences = {
        hiddenKeywords: preferences.hiddenKeywords,
        tagOverrides: newOverrides,
      };
      setPreferences(newPrefs);
      saveKeywordPreferences(locationId, newPrefs);
      toast.success(t("keyword_tag_updated"));
    },
    [preferences, locationId, t],
  );

  // Clear all hidden keywords
  const handleClearHidden = useCallback(() => {
    const newPrefs: KeywordPreferences = {
      hiddenKeywords: new Set(),
      tagOverrides: preferences.tagOverrides,
    };
    setPreferences(newPrefs);
    saveKeywordPreferences(locationId, newPrefs);
    toast.success(t("hidden_keywords_cleared"));
    setShowHidden(false);
  }, [preferences, locationId, t]);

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

  // Get effective relevance (user override or original with auto-tag correction)
  const getEffectiveRelevance = useCallback(
    (
      kw: SearchKeywordsActionResult["keywords"][0],
    ): RelevanceTag | undefined => {
      const override = preferences.tagOverrides.get(kw.id);
      if (override !== undefined) return override;

      const rawRelevance = kw.relevance as RelevanceTag | undefined;

      // Rule: a keyword must NOT be tagged Irrelevant when it matches a word in
      // the location's primary or additional category names or business name
      // (case-insensitive, singular/plural).
      const matches = keywordMatchesBusinessOrCategories(
        kw.keyword,
        locationName,
        categories,
      );

      if (matches) {
        if (rawRelevance === "irrelevant" || rawRelevance === undefined) {
          return "relevant";
        }
      }

      return rawRelevance;
    },
    [preferences.tagOverrides, locationName, categories],
  );

  // Filter keywords based on visibility and tag filter
  const filteredKeywords = useMemo(() => {
    if (!hasData) return [];

    return data.keywords.filter((kw) => {
      const isHidden = preferences.hiddenKeywords.has(kw.id);

      // If showing hidden, only show hidden keywords
      if (showHidden) {
        return isHidden;
      }

      // Otherwise, hide hidden keywords
      if (isHidden) {
        return false;
      }

      // Apply tag filter
      if (tagFilter !== "all" && tagFilter !== "hidden") {
        const effectiveTag = getEffectiveRelevance(kw);
        if (effectiveTag !== tagFilter) {
          return false;
        }
      }

      return true;
    });
  }, [
    hasData,
    data,
    preferences.hiddenKeywords,
    showHidden,
    tagFilter,
    getEffectiveRelevance,
  ]);

  // Pagination
  const totalPages =
    filteredKeywords.length > 0
      ? Math.ceil(filteredKeywords.length / ITEMS_PER_PAGE)
      : 0;
  const paginatedKeywords = useMemo(() => {
    const start = currentPage * ITEMS_PER_PAGE;
    return filteredKeywords.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredKeywords, currentPage]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(0);
  }, [tagFilter, showHidden]);

  // Max impressions for bar scaling
  const maxImpressions =
    data?.keywords.reduce(
      (max, keyword) => Math.max(max, keyword.impressions),
      0,
    ) ?? 0;

  // Relevance counts (using effective relevance with overrides)
  const relevanceCounts = useMemo(() => {
    if (!hasData)
      return {
        relevant: 0,
        location: 0,
        irrelevant: 0,
        competitor: 0,
        unclassified: 0,
        hidden: 0,
      };

    return data.keywords.reduce(
      (acc, kw) => {
        // Count hidden separately
        if (preferences.hiddenKeywords.has(kw.id)) {
          acc.hidden++;
          return acc;
        }

        const effectiveTag = getEffectiveRelevance(kw);
        if (effectiveTag === "relevant") acc.relevant++;
        else if (effectiveTag === "location") acc.location++;
        else if (effectiveTag === "irrelevant") acc.irrelevant++;
        else if (effectiveTag === "competitor") acc.competitor++;
        else acc.unclassified++;
        return acc;
      },
      {
        relevant: 0,
        location: 0,
        irrelevant: 0,
        competitor: 0,
        unclassified: 0,
        hidden: 0,
      },
    );
  }, [hasData, data, preferences.hiddenKeywords, getEffectiveRelevance]);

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
            <div className="bg-zinc-800/40 rounded-xl p-3.5 border border-orange-500">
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
            <div className="bg-zinc-800/40 rounded-xl p-3.5 border border-orange-500">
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

          {/* Relevance Legend with counts - clickable filters */}
          <div className="flex items-center gap-2 mt-4 flex-wrap">
            {/* All filter */}
            <button
              type="button"
              onClick={() => {
                setTagFilter("all");
                setShowHidden(false);
              }}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
                tagFilter === "all" && !showHidden
                  ? "bg-indigo-500/20 border border-indigo-500/30"
                  : "bg-zinc-800/40 border border-zinc-700/40 hover:bg-zinc-700/40",
              )}
            >
              <Filter className="w-3 h-3 text-zinc-400" />
              <span className="text-[11px] text-zinc-300 font-medium">
                {t("filter_all")}
              </span>
            </button>

            {relevanceCounts.relevant > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTagFilter("relevant");
                  setShowHidden(false);
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
                  tagFilter === "relevant"
                    ? "bg-emerald-500/20 border border-emerald-500/30"
                    : "bg-emerald-500/10 border border-emerald-500/15 hover:bg-emerald-500/15",
                )}
              >
                <TrendingUp className="w-3 h-3 text-emerald-400" />
                <span className="text-[11px] text-emerald-300 font-medium">
                  {t("keyword_relevant")}
                </span>
                <span className="text-[10px] text-emerald-400/60 font-mono">
                  {relevanceCounts.relevant}
                </span>
              </button>
            )}
            {relevanceCounts.location > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTagFilter("location");
                  setShowHidden(false);
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
                  tagFilter === "location"
                    ? "bg-amber-500/20 border border-amber-500/30"
                    : "bg-amber-500/10 border border-amber-500/15 hover:bg-amber-500/15",
                )}
              >
                <MapPin className="w-3 h-3 text-amber-400" />
                <span className="text-[11px] text-amber-300 font-medium">
                  {t("keyword_location")}
                </span>
                <span className="text-[10px] text-amber-400/60 font-mono">
                  {relevanceCounts.location}
                </span>
              </button>
            )}
            {relevanceCounts.competitor > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTagFilter("competitor");
                  setShowHidden(false);
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
                  tagFilter === "competitor"
                    ? "bg-purple-500/20 border border-purple-500/30"
                    : "bg-purple-500/10 border border-purple-500/15 hover:bg-purple-500/15",
                )}
              >
                <Eye className="w-3 h-3 text-purple-400" />
                <span className="text-[11px] text-purple-300 font-medium">
                  {t("keyword_competitor")}
                </span>
                <span className="text-[10px] text-purple-400/60 font-mono">
                  {relevanceCounts.competitor}
                </span>
              </button>
            )}
            {relevanceCounts.irrelevant > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTagFilter("irrelevant");
                  setShowHidden(false);
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
                  tagFilter === "irrelevant"
                    ? "bg-red-500/20 border border-red-500/30"
                    : "bg-red-500/10 border border-red-500/15 hover:bg-red-500/15",
                )}
              >
                <AlertTriangle className="w-3 h-3 text-red-400" />
                <span className="text-[11px] text-red-300 font-medium">
                  {t("keyword_irrelevant")}
                </span>
                <span className="text-[10px] text-red-400/60 font-mono">
                  {relevanceCounts.irrelevant}
                </span>
              </button>
            )}
            {relevanceCounts.hidden > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowHidden(true);
                  setTagFilter("all");
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
                  showHidden
                    ? "bg-zinc-500/20 border border-orange-500"
                    : "bg-zinc-800/40 border border-orange-500 hover:bg-zinc-700/40",
                )}
              >
                <EyeOff className="w-3 h-3 text-zinc-400" />
                <span className="text-[11px] text-zinc-300 font-medium">
                  {t("hidden")}
                </span>
                <span className="text-[10px] text-zinc-400/60 font-mono">
                  {relevanceCounts.hidden}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Keywords List */}
      <Content className={cn("p-4 flex-1 min-h-0", isEmbedded ? "px-0" : "")}>
        {!hasData || data.keywords.length === 0 ? (
          <EmptyState />
        ) : filteredKeywords.length === 0 ? (
          /* No keywords match filter */
          <div className="text-center py-8">
            <div className="w-12 h-12 mx-auto rounded-full bg-zinc-800 flex items-center justify-center mb-3">
              <Filter className="w-6 h-6 text-zinc-500" />
            </div>
            <p className="text-sm text-zinc-500">{t("no_keywords_match")}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => {
                setTagFilter("all");
                setShowHidden(false);
              }}
            >
              {t("clear_filters")}
            </Button>
          </div>
        ) : (
          <>
            {/* Hidden keywords header with clear button */}
            {showHidden && (
              <div className="flex items-center justify-between mb-3 p-2 bg-zinc-800/40 rounded-lg">
                <span className="text-xs text-zinc-400">
                  {t("showing_hidden_keywords", {
                    count: relevanceCounts.hidden,
                  })}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-zinc-400 hover:text-white"
                  onClick={handleClearHidden}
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
                    relevance={getEffectiveRelevance(kw)}
                    onHide={
                      showHidden ? handleUnhideKeyword : handleHideKeyword
                    }
                    onTagChange={handleTagChange}
                    t={t}
                  />
                ))}
              </div>
            </AnimatePresence>

            {/* Pagination */}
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
                    onClick={() => {
                      setCurrentPage((p) => p - 1);
                    }}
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
                    onClick={() => {
                      setCurrentPage((p) => p + 1);
                    }}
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

      {/* Hide Confirmation Dialog */}
      <AlertDialog open={hideDialogOpen} onOpenChange={setHideDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("hide_keyword_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("hide_keyword_confirm", {
                keyword: keywordToHide?.keyword ?? "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmHideKeyword}>
              {t("hide")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Wrapper>
  );
}
