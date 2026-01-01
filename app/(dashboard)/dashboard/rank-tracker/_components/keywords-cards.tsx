// app/(dashboard)/dashboard/rank-tracker/_components/keywords-cards.tsx
"use client";

import { motion } from "framer-motion";
import {
  Crown,
  Medal,
  Award,
  TrendingUp,
  TrendingDown,
  MapPin,
  Clock,
  ExternalLink,
  RefreshCw,
  Trash2,
  Loader2,
  MoreVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { KeywordWithLocation } from "@/app/actions/seo-rankings";
import { formatDistanceToNow } from "date-fns";

interface KeywordsCardsProps {
  keywords: KeywordWithLocation[];
  refreshingIds: Set<string>;
  onRefresh: (id: string) => void;
  onDelete: (id: string) => void;
  onSelect: (keyword: KeywordWithLocation) => void;
}

export function KeywordsCards({
  keywords,
  refreshingIds,
  onRefresh,
  onDelete,
  onSelect,
}: KeywordsCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {keywords.map((keyword, index) => (
        <KeywordCard
          key={keyword.id}
          keyword={keyword}
          index={index}
          isRefreshing={refreshingIds.has(keyword.id)}
          onRefresh={() => onRefresh(keyword.id)}
          onDelete={() => onDelete(keyword.id)}
          onSelect={() => onSelect(keyword)}
        />
      ))}
    </div>
  );
}

interface KeywordCardProps {
  keyword: KeywordWithLocation;
  index: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  onDelete: () => void;
  onSelect: () => void;
}

function KeywordCard({
  keyword,
  index,
  isRefreshing,
  onRefresh,
  onDelete,
  onSelect,
}: KeywordCardProps) {
  const rank = keyword.currentRank;
  const prevRank = keyword.previousRank;

  // Get rank info
  const getRankInfo = () => {
    if (!rank || rank > 100) {
      return { text: "100+", color: "text-zinc-500", bg: "bg-zinc-800", gradient: "", icon: null };
    }
    if (rank === 1) {
      return {
        text: "#1",
        color: "text-amber-400",
        bg: "bg-gradient-to-br from-amber-500/20 to-yellow-500/10",
        gradient: "from-amber-500/10 to-orange-500/5",
        icon: Crown,
      };
    }
    if (rank <= 3) {
      return { text: `#${rank}`, color: "text-amber-400", bg: "bg-amber-500/10", gradient: "", icon: Medal };
    }
    if (rank <= 10) {
      return { text: `#${rank}`, color: "text-green-400", bg: "bg-green-500/10", gradient: "", icon: Award };
    }
    if (rank <= 20) {
      return { text: `#${rank}`, color: "text-blue-400", bg: "bg-blue-500/10", gradient: "", icon: null };
    }
    return { text: `#${rank}`, color: "text-zinc-400", bg: "bg-zinc-800", gradient: "", icon: null };
  };

  // Get change
  const getChange = () => {
    if (!rank || !prevRank) return null;
    const diff = prevRank - rank;
    if (diff === 0) return null;
    if (diff > 0) return { value: diff, icon: TrendingUp, color: "text-green-400" };
    return { value: Math.abs(diff), icon: TrendingDown, color: "text-red-400" };
  };

  const rankInfo = getRankInfo();
  const change = getChange();
  const RankIcon = rankInfo.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      onClick={onSelect}
      className={cn(
        "relative group rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 cursor-pointer transition-all hover:border-zinc-700 hover:bg-zinc-900/80",
        rankInfo.gradient && `bg-gradient-to-br ${rankInfo.gradient}`
      )}
    >
      {/* Top Row - Rank & Actions */}
      <div className="flex items-start justify-between mb-4">
        {/* Rank Badge */}
        <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-lg", rankInfo.bg)}>
          {RankIcon && <RankIcon className={cn("h-4 w-4", rankInfo.color)} />}
          <span className={cn("font-bold text-lg", rankInfo.color)}>{rankInfo.text}</span>
          
          {/* Change Badge */}
          {change && (
            <Badge
              variant="outline"
              className={cn(
                "ml-1 gap-0.5 text-xs border-transparent",
                change.color,
                change.value > 0 ? "bg-green-500/10" : "bg-red-500/10"
              )}
            >
              <change.icon className="h-3 w-3" />
              {change.value}
            </Badge>
          )}
        </div>

        {/* Actions Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-zinc-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation();
                window.open(
                  `https://www.google.com/search?q=${encodeURIComponent(keyword.term)}`,
                  "_blank"
                );
              }}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Search on Google
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation();
                onRefresh();
              }}
              disabled={isRefreshing}
            >
              {isRefreshing ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Refresh Rank
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="text-red-400 focus:text-red-400"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Keyword */}
      <h3 className="font-medium text-white mb-3 line-clamp-2 group-hover:text-orange-400 transition-colors">
        {keyword.term}
      </h3>

      {/* Footer */}
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <div className="flex items-center gap-1 truncate">
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="truncate">{keyword.location.name}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Clock className="h-3 w-3" />
          {keyword.lastCheck
            ? formatDistanceToNow(new Date(keyword.lastCheck), { addSuffix: false })
            : "Never"}
        </div>
      </div>

      {/* Refreshing Overlay */}
      {isRefreshing && (
        <div className="absolute inset-0 bg-zinc-900/80 rounded-xl flex items-center justify-center">
          <Loader2 className="h-6 w-6 text-orange-400 animate-spin" />
        </div>
      )}
    </motion.div>
  );
}
