// app/(dashboard)/dashboard/rank-tracker/_components/keywords-table.tsx
"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Crown,
  Medal,
  Award,
  TrendingUp,
  TrendingDown,
  Minus,
  MapPin,
  Clock,
  ExternalLink,
  RefreshCw,
  Trash2,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { KeywordWithLocation } from "@/app/actions/seo-rankings";
import { formatDistanceToNow } from "date-fns";

interface KeywordsTableProps {
  keywords: KeywordWithLocation[];
  refreshingIds: Set<string>;
  onRefresh: (id: string) => void;
  onDelete: (id: string) => void;
  onSelect: (keyword: KeywordWithLocation) => void;
}

export function KeywordsTable({
  keywords,
  refreshingIds,
  onRefresh,
  onDelete,
  onSelect,
}: KeywordsTableProps) {
  return (
    <TooltipProvider>
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-12 gap-4 px-4 py-3 border-b border-zinc-800 bg-zinc-900/80">
          <div className="col-span-1 text-xs font-medium text-zinc-500 uppercase tracking-wider text-center">
            Rank
          </div>
          <div className="col-span-4 text-xs font-medium text-zinc-500 uppercase tracking-wider">
            Keyword
          </div>
          <div className="col-span-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">
            Location
          </div>
          <div className="col-span-1 text-xs font-medium text-zinc-500 uppercase tracking-wider text-center">
            Change
          </div>
          <div className="col-span-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">
            Last Check
          </div>
          <div className="col-span-2 text-xs font-medium text-zinc-500 uppercase tracking-wider text-right">
            Actions
          </div>
        </div>

        {/* Body */}
        <div className="divide-y divide-zinc-800/50">
          <AnimatePresence mode="popLayout">
            {keywords.map((keyword, index) => (
              <KeywordRow
                key={keyword.id}
                keyword={keyword}
                index={index}
                isRefreshing={refreshingIds.has(keyword.id)}
                onRefresh={() => onRefresh(keyword.id)}
                onDelete={() => onDelete(keyword.id)}
                onSelect={() => onSelect(keyword)}
              />
            ))}
          </AnimatePresence>
        </div>
      </div>
    </TooltipProvider>
  );
}

interface KeywordRowProps {
  keyword: KeywordWithLocation;
  index: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  onDelete: () => void;
  onSelect: () => void;
}

function KeywordRow({
  keyword,
  index,
  isRefreshing,
  onRefresh,
  onDelete,
  onSelect,
}: KeywordRowProps) {
  const rank = keyword.currentRank;
  const prevRank = keyword.previousRank;

  // Get rank display info
  const getRankInfo = () => {
    if (!rank || rank > 100) {
      return { text: "100+", color: "text-zinc-500", bg: "bg-zinc-800/50", icon: null };
    }
    if (rank === 1) {
      return { text: "1", color: "text-amber-400", bg: "bg-gradient-to-br from-amber-500/20 to-yellow-500/10", icon: Crown };
    }
    if (rank <= 3) {
      return { text: String(rank), color: "text-amber-400", bg: "bg-amber-500/10", icon: Medal };
    }
    if (rank <= 10) {
      return { text: String(rank), color: "text-green-400", bg: "bg-green-500/10", icon: Award };
    }
    if (rank <= 20) {
      return { text: String(rank), color: "text-blue-400", bg: "bg-blue-500/10", icon: null };
    }
    return { text: String(rank), color: "text-zinc-400", bg: "bg-zinc-800/50", icon: null };
  };

  // Get change info
  const getChange = () => {
    if (!rank || !prevRank) return null;
    const diff = prevRank - rank;
    if (diff === 0) return { value: 0, icon: Minus, color: "text-zinc-500", bg: "bg-zinc-800" };
    if (diff > 0) return { value: diff, icon: TrendingUp, color: "text-green-400", bg: "bg-green-500/10" };
    return { value: Math.abs(diff), icon: TrendingDown, color: "text-red-400", bg: "bg-red-500/10" };
  };

  const rankInfo = getRankInfo();
  const change = getChange();
  const RankIcon = rankInfo.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -10 }}
      transition={{ delay: index * 0.02 }}
      onClick={onSelect}
      className="grid grid-cols-12 gap-4 px-4 py-3 items-center hover:bg-zinc-800/30 transition-colors cursor-pointer group"
    >
      {/* Rank */}
      <div className="col-span-1 flex justify-center">
        <div
          className={cn(
            "w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm transition-transform group-hover:scale-105",
            rankInfo.bg,
            rankInfo.color
          )}
        >
          {RankIcon ? <RankIcon className="h-5 w-5" /> : `#${rankInfo.text}`}
        </div>
      </div>

      {/* Keyword */}
      <div className="col-span-4 min-w-0">
        <p className="font-medium text-white truncate group-hover:text-orange-400 transition-colors">
          {keyword.term}
        </p>
        {keyword.location.websiteUrl && (
          <p className="text-xs text-zinc-500 truncate mt-0.5">
            {keyword.location.websiteUrl}
          </p>
        )}
      </div>

      {/* Location */}
      <div className="col-span-2 min-w-0">
        <div className="flex items-center gap-1.5 text-sm text-zinc-400">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{keyword.location.name}</span>
        </div>
      </div>

      {/* Change */}
      <div className="col-span-1 flex justify-center">
        {change ? (
          <Badge
            variant="outline"
            className={cn("gap-1 text-xs", change.color, change.bg, "border-transparent")}
          >
            <change.icon className="h-3 w-3" />
            {change.value > 0 ? change.value : "—"}
          </Badge>
        ) : (
          <span className="text-zinc-600 text-sm">—</span>
        )}
      </div>

      {/* Last Check */}
      <div className="col-span-2">
        <div className="flex items-center gap-1.5 text-sm text-zinc-500">
          <Clock className="h-3.5 w-3.5" />
          {keyword.lastCheck
            ? formatDistanceToNow(new Date(keyword.lastCheck), { addSuffix: true })
            : "Never"}
        </div>
      </div>

      {/* Actions */}
      <div className="col-span-2 flex items-center justify-end gap-1">
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-zinc-500 hover:text-white"
                onClick={(e) => {
                  e.stopPropagation();
                  window.open(
                    `https://www.google.com/search?q=${encodeURIComponent(keyword.term)}`,
                    "_blank"
                  );
                }}
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Search on Google</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-zinc-500 hover:text-orange-400"
                onClick={(e) => {
                  e.stopPropagation();
                  onRefresh();
                }}
                disabled={isRefreshing}
              >
                {isRefreshing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Refresh Rank</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-zinc-500 hover:text-red-400"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Delete</TooltipContent>
          </Tooltip>
        </div>

        <ChevronRight className="h-4 w-4 text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </motion.div>
  );
}
