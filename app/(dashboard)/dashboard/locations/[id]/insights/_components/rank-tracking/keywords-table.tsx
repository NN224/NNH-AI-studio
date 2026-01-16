"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/keywords-table.tsx
// Keywords table with rankings, trends, and grid coverage

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, Map, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { KeywordData } from "@/app/data/insights";

// ============================================================================
// Types
// ============================================================================

interface KeywordsTableProps {
  keywords: KeywordData[];
  selectedKeywordId: string | null;
  onSelectKeyword: (id: string) => void;
}

// ============================================================================
// Rank Badge Component
// ============================================================================

function RankBadge({ rank }: { rank: number | null }) {
  if (rank === null || rank > 100) {
    return (
      <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-zinc-700 text-zinc-400 font-bold text-sm">
        100+
      </span>
    );
  }

  const color =
    rank <= 3
      ? "bg-emerald-500/20 text-emerald-500"
      : rank <= 10
        ? "bg-amber-500/20 text-amber-500"
        : rank <= 20
          ? "bg-orange-500/20 text-orange-500"
          : "bg-red-500/20 text-red-500";

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center w-10 h-10 rounded-full font-bold text-sm",
        color,
      )}
    >
      #{rank}
    </span>
  );
}

// ============================================================================
// Change Badge Component
// ============================================================================

function ChangeBadge({
  currentRank,
  previousRank,
}: {
  currentRank: number | null;
  previousRank: number | null;
}) {
  const t = useTranslations("insights");

  if (currentRank === null || previousRank === null) {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-zinc-700/50 text-zinc-400 border-zinc-600"
      >
        <Minus className="h-3 w-3" />
        {t("new")}
      </Badge>
    );
  }

  const change = previousRank - currentRank;

  if (change === 0) {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-zinc-700/50 text-zinc-400 border-zinc-600"
      >
        <Minus className="h-3 w-3" />0
      </Badge>
    );
  }

  const isPositive = change > 0;

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1",
        isPositive
          ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
          : "bg-red-500/10 text-red-500 border-red-500/20",
      )}
    >
      {isPositive ? (
        <TrendingUp className="h-3 w-3" />
      ) : (
        <TrendingDown className="h-3 w-3" />
      )}
      {isPositive ? "+" : ""}
      {change}
    </Badge>
  );
}

// ============================================================================
// Coverage Bar Component
// ============================================================================

function CoverageBar({ percentage }: { percentage: number }) {
  const color =
    percentage >= 80
      ? "bg-emerald-500"
      : percentage >= 50
        ? "bg-amber-500"
        : "bg-red-500";

  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <motion.div
          className={cn("h-full rounded-full", color)}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
      <span className="text-xs text-zinc-400 min-w-[35px] text-right">
        {percentage}%
      </span>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function KeywordsTable({
  keywords,
  selectedKeywordId,
  onSelectKeyword,
}: KeywordsTableProps) {
  const t = useTranslations("insights");

  return (
    <div className="divide-y divide-zinc-800">
      {keywords.map((keyword, index) => {
        const isSelected = keyword.id === selectedKeywordId;
        // Mock coverage - in real implementation, this comes from geo-grid results
        const coverage = Math.floor(Math.random() * 40) + 60;

        return (
          <motion.div
            key={keyword.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={cn(
              "flex items-center gap-4 p-4 transition-all cursor-pointer",
              isSelected
                ? "bg-indigo-500/5 border-l-2 border-l-indigo-500"
                : "hover:bg-white/[0.02]",
            )}
            onClick={() => onSelectKeyword(keyword.id)}
          >
            {/* Keyword Info */}
            <div className="flex-1">
              <div className="font-medium mb-1">{keyword.term}</div>
              <div className="text-xs text-zinc-500">
                {t("last_checked")}{" "}
                {keyword.lastCheck
                  ? formatTimeAgo(new Date(keyword.lastCheck))
                  : t("never")}
              </div>
            </div>

            {/* Current Rank */}
            <div className="text-center min-w-[80px]">
              <RankBadge rank={keyword.currentRank} />
            </div>

            {/* Change */}
            <div className="text-center min-w-[80px]">
              <ChangeBadge
                currentRank={keyword.currentRank}
                previousRank={keyword.previousRank}
              />
            </div>

            {/* Grid Coverage */}
            <div className="min-w-[140px]">
              <CoverageBar percentage={coverage} />
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon-sm"
                className={cn(
                  "text-zinc-400",
                  isSelected && "text-indigo-400 bg-indigo-500/10",
                )}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectKeyword(keyword.id);
                }}
              >
                <Map className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-zinc-400 hover:text-white"
                onClick={(e) => {
                  e.stopPropagation();
                  // TODO: Implement refresh single keyword
                }}
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) {
    return `${diffMins}m ago`;
  } else if (diffHours < 24) {
    return `${diffHours}h ago`;
  } else {
    return `${diffDays}d ago`;
  }
}
