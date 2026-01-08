// app/(dashboard)/dashboard/rank-tracker/seo-rankings-client.tsx
"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Trophy,
  TrendingUp,
  Target,
  Search,
  Plus,
  Sparkles,
  Globe,
  RefreshCw,
  Loader2,
  ExternalLink,
  MoreHorizontal,
  Trash2,
  Medal,
  Award,
  Calendar,
  MapPin,
  BarChart3,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { KeywordWithLocation } from "@/app/actions/seo-rankings";
import { AddKeywordDialog } from "./components/add-keyword-dialog";
import { EmptyState } from "./components/empty-state";
import { refreshKeywordRank, deleteKeyword } from "@/app/actions/rank-tracker";
import { ContextProvider } from "@/components/agent/context-provider";
import type { RankingsContextData } from "@/lib/store/agent-store";
import { useServerAction } from "@/hooks/use-server-action";

interface SEORankingsClientProps {
  initialKeywords: KeywordWithLocation[];
  initialStats: {
    totalKeywords: number;
    inTop3: number;
    inTop10: number;
    improved: number;
    declined: number;
    notRanking: number;
  };
  locations: { id: string; name: string }[];
  initialLocationFilter?: string;
}

// Helper functions for rank display
const getRankDisplay = (rank: number | null) => {
  if (!rank || rank > 100)
    return { text: "100+", color: "text-zinc-500", bg: "bg-zinc-800" };
  if (rank === 1)
    return {
      text: "#1",
      color: "text-amber-400",
      bg: "bg-gradient-to-br from-amber-500/20 to-yellow-500/20",
      icon: Trophy,
    };
  if (rank <= 3)
    return {
      text: `#${rank}`,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      icon: Medal,
    };
  if (rank <= 10)
    return {
      text: `#${rank}`,
      color: "text-green-400",
      bg: "bg-green-500/10",
      icon: Award,
    };
  if (rank <= 20)
    return { text: `#${rank}`, color: "text-blue-400", bg: "bg-blue-500/10" };
  return { text: `#${rank}`, color: "text-zinc-400", bg: "bg-zinc-800" };
};

const getChangeDisplay = (current: number | null, previous: number | null) => {
  if (!current || !previous || current > 100 || previous > 100) return null;
  const change = previous - current; // positive = improved
  if (change === 0) return { text: "—", color: "text-zinc-500" };
  if (change > 0) return { text: `↑${change}`, color: "text-green-400" };
  return { text: `↓${Math.abs(change)}`, color: "text-red-400" };
};

const formatTime = (date: Date | null) => {
  if (!date) return "Never";
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
};

export function SEORankingsClient({
  initialKeywords,
  initialStats,
  locations,
  initialLocationFilter,
}: SEORankingsClientProps) {
  const t = useTranslations("rank_tracker");
  const [keywords, setKeywords] = useState(initialKeywords);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<string>(
    initialLocationFilter || "all",
  );
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(
    initialKeywords[0]?.id || null,
  );
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  // Filter keywords
  const filteredKeywords = useMemo(() => {
    let result = [...keywords];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (k) =>
          k.term.toLowerCase().includes(q) ||
          k.location.name.toLowerCase().includes(q),
      );
    }
    if (selectedLocation !== "all") {
      result = result.filter((k) => k.location.id === selectedLocation);
    }
    // Sort by rank (best first), then not ranking at end
    result.sort((a, b) => {
      const rankA = a.currentRank ?? 999;
      const rankB = b.currentRank ?? 999;
      return rankA - rankB;
    });
    return result;
  }, [keywords, searchQuery, selectedLocation]);

  const selectedKeywordData = filteredKeywords.find(
    (k) => k.id === selectedKeyword,
  );

  // Handler for keyword deletion (passed to child components)
  const handleKeywordDeleted = (id: string) => {
    setKeywords((prev) => prev.filter((k) => k.id !== id));
    if (selectedKeyword === id) {
      setSelectedKeyword(filteredKeywords[0]?.id || null);
    }
  };

  // Empty state
  if (keywords.length === 0) {
    return (
      <div className="flex flex-col h-[calc(100vh-7rem)]">
        <EmptyState
          hasLocations={locations.length > 0}
          onAddKeyword={() => setAddDialogOpen(true)}
        />
        <AddKeywordDialog
          open={addDialogOpen}
          onOpenChange={setAddDialogOpen}
          locations={locations}
        />
      </div>
    );
  }

  // Prepare context data for AI sidebar
  const selectedLocationData = locations.find(
    (loc) => loc.id === selectedLocation,
  );
  const contextData: RankingsContextData = {
    keywords: filteredKeywords.map((kw) => ({
      keyword: kw.term,
      currentRank: kw.currentRank,
      previousRank: kw.previousRank,
      trend:
        !kw.currentRank || kw.currentRank > 100
          ? "new"
          : !kw.previousRank || kw.previousRank > 100
            ? "new"
            : kw.currentRank < kw.previousRank
              ? "up"
              : kw.currentRank > kw.previousRank
                ? "down"
                : "stable",
    })),
    locationName: selectedLocationData?.name,
  };

  return (
    <ContextProvider
      context={{
        pageType: "rankings",
        data: contextData,
        suggestedActions: [
          "Suggest new keywords",
          "Analyze competitor rankings",
          "Explain ranking drop",
        ],
      }}
    >
      <div className="flex flex-col h-[calc(100vh-7rem)]">
        {/* Header */}
        <div className="shrink-0 space-y-4 pb-4">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
          >
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-6 w-6 text-orange-400" />
                  {t("seo_rankings")}
                </h1>
                <Badge variant="secondary" className="gap-1.5 px-2.5 py-1">
                  <Globe className="h-3.5 w-3.5" />
                  {t("overview")}
                </Badge>
              </div>
              <p className="text-sm text-zinc-400">
                {t("track_google_positions")}
              </p>
            </div>
            <Button
              onClick={() => setAddDialogOpen(true)}
              className="gap-2 bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/25"
            >
              <Plus className="h-4 w-4" />
              {t("add_keyword")}
            </Button>
          </motion.div>

          {/* Quick Stats */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="grid grid-cols-4 gap-2"
          >
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/50 px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-500/10">
                <Target className="h-4 w-4 text-blue-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-white leading-none">
                  {initialStats.totalKeywords}
                </p>
                <p className="text-[10px] text-zinc-500">{t("keywords")}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/50 px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-500/10">
                <Trophy className="h-4 w-4 text-amber-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-white leading-none">
                  {initialStats.inTop3}
                </p>
                <p className="text-[10px] text-zinc-500">{t("top_3")}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/50 px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-green-500/10">
                <BarChart3 className="h-4 w-4 text-green-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-white leading-none">
                  {initialStats.inTop10}
                </p>
                <p className="text-[10px] text-zinc-500">{t("top_10")}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/50 px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-500/10">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-white leading-none">
                  {initialStats.improved}
                </p>
                <p className="text-[10px] text-zinc-500">{t("improved")}</p>
              </div>
            </div>
          </motion.div>

          {/* Search & Filter */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex gap-3"
          >
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                placeholder={t("search_keywords")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-zinc-900/50 border-zinc-800"
              />
            </div>
            {locations.length > 1 && (
              <Select
                value={selectedLocation}
                onValueChange={setSelectedLocation}
              >
                <SelectTrigger className="w-[180px] bg-zinc-900/50 border-zinc-800">
                  <Globe className="h-4 w-4 mr-2 text-zinc-500" />
                  <SelectValue placeholder={t("all_locations")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("all_locations")}</SelectItem>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </motion.div>
        </div>

        {/* Split View Content */}
        <div className="flex-1 flex gap-4 min-h-0 overflow-hidden">
          {/* Left: Keyword Detail Card */}
          {selectedKeywordData && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="w-[340px] flex-shrink-0"
            >
              <KeywordDetailCard
                keyword={selectedKeywordData}
                onKeywordDeleted={handleKeywordDeleted}
              />
            </motion.div>
          )}

          {/* Right: Keywords List */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900/30 overflow-hidden"
          >
            <ScrollArea className="h-full">
              <div className="p-2 space-y-1">
                {filteredKeywords.map((keyword, index) => (
                  <KeywordListItem
                    key={keyword.id}
                    keyword={keyword}
                    index={index}
                    isSelected={selectedKeyword === keyword.id}
                    onClick={() => setSelectedKeyword(keyword.id)}
                  />
                ))}
              </div>
            </ScrollArea>
          </motion.div>
        </div>

        <AddKeywordDialog
          open={addDialogOpen}
          onOpenChange={setAddDialogOpen}
          locations={locations}
        />
      </div>
    </ContextProvider>
  );
}

// Keyword Detail Card (Left Panel) - with its own useServerAction hooks
function KeywordDetailCard({
  keyword,
  onKeywordDeleted,
}: {
  keyword: KeywordWithLocation;
  onKeywordDeleted: (id: string) => void;
}) {
  const t = useTranslations("rank_tracker");
  const { execute: executeRefresh, isPending: isRefreshing } = useServerAction(
    refreshKeywordRank,
    {
      successMessage: "Rank updated!",
      showErrorToast: true,
      onSuccess: () => {
        window.location.reload();
      },
    },
  );

  const { execute: executeDelete, isPending: isDeleting } = useServerAction(
    deleteKeyword,
    {
      successMessage: "Keyword deleted",
      showErrorToast: true,
      onSuccess: () => {
        onKeywordDeleted(keyword.id);
      },
    },
  );

  const handleRefresh = () => {
    executeRefresh({ keywordId: keyword.id, locationId: keyword.location.id });
  };

  const handleDelete = () => {
    executeDelete({ keywordId: keyword.id, locationId: keyword.location.id });
  };

  const rankInfo = getRankDisplay(keyword.currentRank);
  const changeInfo = getChangeDisplay(
    keyword.currentRank,
    keyword.previousRank,
  );
  const RankIcon = rankInfo.icon;

  return (
    <div className="h-full rounded-xl border border-zinc-800 bg-zinc-900/80 overflow-hidden flex flex-col">
      {/* Header with Rank */}
      <div className={cn("relative p-6 text-center", rankInfo.bg)}>
        <div className="absolute top-3 right-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-zinc-400 hover:text-white"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() =>
                  window.open(
                    `https://www.google.com/search?q=${encodeURIComponent(keyword.term)}`,
                    "_blank",
                  )
                }
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                {t("search_on_google")}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleDelete}
                disabled={isDeleting}
                className="text-red-400"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {t("delete_keyword")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Rank Display */}
        <div className="mb-4">
          {RankIcon && (
            <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-amber-400/20 to-yellow-500/20 flex items-center justify-center mb-3 border border-amber-500/30">
              <RankIcon className="h-8 w-8 text-amber-400" />
            </div>
          )}
          <div className={cn("text-5xl font-bold", rankInfo.color)}>
            {rankInfo.text}
          </div>
          <p className="text-sm text-zinc-400 mt-1">{t("current_position")}</p>
        </div>

        {/* Change Badge */}
        {changeInfo && (
          <Badge
            className={cn(
              "text-sm px-3 py-1",
              changeInfo.color,
              "bg-transparent border-current/30",
            )}
          >
            {changeInfo.text} {t("from_last_check")}
          </Badge>
        )}
      </div>

      {/* Keyword Info */}
      <div className="flex-1 p-5 space-y-4">
        {/* Keyword Term */}
        <div>
          <p className="text-xs text-zinc-500 mb-1">{t("keyword_label")}</p>
          <h2 className="text-lg font-semibold text-white">{keyword.term}</h2>
          {keyword.location.websiteUrl && (
            <p className="text-sm text-zinc-400 truncate">
              {keyword.location.websiteUrl}
            </p>
          )}
        </div>

        {/* Location */}
        <div className="flex items-center gap-2 text-zinc-400">
          <MapPin className="h-4 w-4" />
          <span className="text-sm">{keyword.location.name}</span>
        </div>

        {/* Last Check */}
        <div className="flex items-center gap-2 text-zinc-400">
          <Calendar className="h-4 w-4" />
          <span className="text-sm">
            {t("last_checked")}: {formatTime(keyword.lastCheck)}
          </span>
        </div>

        {/* History Sparkline Placeholder */}
        {keyword.history && keyword.history.length > 1 && (
          <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50">
            <p className="text-xs text-zinc-500 mb-2">{t("seven_day_trend")}</p>
            <div className="h-12 flex items-end gap-1">
              {keyword.history.slice(-7).map((h, i) => {
                const rank = h.rank ?? 100;
                const height = Math.max(10, 100 - rank);
                return (
                  <div
                    key={i}
                    className="flex-1 bg-gradient-to-t from-orange-500 to-orange-400 rounded-t opacity-80"
                    style={{ height: `${height}%` }}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] text-zinc-500 mt-1">
              <span>{t("seven_days_ago")}</span>
              <span>{t("today")}</span>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-zinc-800">
        <Button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="w-full gap-2 bg-orange-500 hover:bg-orange-600"
        >
          {isRefreshing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          {t("refresh_rank")}
        </Button>
      </div>
    </div>
  );
}

// Keyword List Item (Right Panel) - with its own useServerAction hook for refresh
function KeywordListItem({
  keyword,
  index,
  isSelected,
  onClick,
}: {
  keyword: KeywordWithLocation;
  index: number;
  isSelected: boolean;
  onClick: () => void;
}) {
  const { execute: executeRefresh, isPending: isRefreshing } = useServerAction(
    refreshKeywordRank,
    {
      successMessage: "Rank updated!",
      showErrorToast: true,
      onSuccess: () => {
        window.location.reload();
      },
    },
  );

  const handleRefresh = () => {
    executeRefresh({ keywordId: keyword.id, locationId: keyword.location.id });
  };

  const rankInfo = getRankDisplay(keyword.currentRank);
  const changeInfo = getChangeDisplay(
    keyword.currentRank,
    keyword.previousRank,
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.02 }}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all",
        isSelected
          ? "bg-orange-500/10 border border-orange-500/30"
          : "hover:bg-zinc-800/50 border border-transparent",
      )}
    >
      {/* Rank Badge */}
      <div
        className={cn(
          "w-12 h-12 rounded-lg flex items-center justify-center font-bold text-sm",
          rankInfo.bg,
          rankInfo.color,
        )}
      >
        {rankInfo.text}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-white truncate">{keyword.term}</p>
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span className="truncate">{keyword.location.name}</span>
          <span>•</span>
          <span>{formatTime(keyword.lastCheck)}</span>
        </div>
      </div>

      {/* Change */}
      {changeInfo && (
        <span className={cn("text-sm font-medium", changeInfo.color)}>
          {changeInfo.text}
        </span>
      )}

      {/* Refresh */}
      <Button
        variant="ghost"
        size="icon"
        onClick={(e) => {
          e.stopPropagation();
          handleRefresh();
        }}
        disabled={isRefreshing}
        className="h-8 w-8 text-zinc-400 hover:text-white"
      >
        {isRefreshing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <RefreshCw className="h-4 w-4" />
        )}
      </Button>
    </motion.div>
  );
}
