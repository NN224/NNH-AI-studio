// app/(dashboard)/dashboard/rank-tracker/components/keyword-row.tsx
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Trash2,
  MoreHorizontal,
  ExternalLink,
  Trophy,
  Medal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { refreshKeywordRank, deleteKeyword } from "@/app/actions/rank-tracker";
import { useServerAction } from "@/hooks/use-server-action";
import type { KeywordWithLocation } from "@/app/actions/seo-rankings";
import { MiniSparkline } from "./mini-sparkline";

interface KeywordRowProps {
  keyword: KeywordWithLocation;
  index: number;
  isSelected: boolean;
  onToggleSelect: () => void;
}

export function KeywordRow({
  keyword,
  index,
  isSelected,
  onToggleSelect,
}: KeywordRowProps) {
  const t = useTranslations("keyword_row");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const { execute: executeRefresh, isPending: isRefreshing } = useServerAction(
    refreshKeywordRank,
    {
      successMessage: (data) =>
        t("rank_updated", { position: data.rank ?? ">100" }),
      showErrorToast: true,
    },
  );

  const { execute: executeDelete, isPending: isDeleting } = useServerAction(
    deleteKeyword,
    {
      successMessage: t("keyword_removed"),
      showErrorToast: true,
      onSuccess: () => {
        setDeleteDialogOpen(false);
        window.location.reload();
      },
    },
  );

  const handleRefresh = () => {
    executeRefresh({ keywordId: keyword.id, locationId: keyword.location.id });
  };

  const handleDelete = () => {
    executeDelete({ keywordId: keyword.id, locationId: keyword.location.id });
  };

  // Calculate change
  const change =
    keyword.previousRank && keyword.currentRank
      ? keyword.previousRank - keyword.currentRank
      : null;

  // Format last check date
  const lastCheckText = keyword.lastCheck
    ? formatRelativeTime(new Date(keyword.lastCheck), t)
    : t("never");

  // Get rank badge styling
  const getRankStyle = (rank: number | null) => {
    if (!rank) return { bg: "bg-zinc-800", text: "text-zinc-400", icon: null };
    if (rank === 1)
      return {
        bg: "bg-gradient-to-r from-amber-500 to-yellow-400",
        text: "text-black font-bold",
        icon: Trophy,
      };
    if (rank <= 3)
      return {
        bg: "bg-gradient-to-r from-amber-600/80 to-amber-500/80",
        text: "text-white font-semibold",
        icon: Medal,
      };
    if (rank <= 10)
      return {
        bg: "bg-green-500/20 border border-green-500/30",
        text: "text-green-400",
        icon: null,
      };
    if (rank <= 20)
      return {
        bg: "bg-blue-500/20 border border-blue-500/30",
        text: "text-blue-400",
        icon: null,
      };
    return {
      bg: "bg-zinc-800 border border-zinc-700",
      text: "text-zinc-400",
      icon: null,
    };
  };

  const rankStyle = getRankStyle(keyword.currentRank);

  return (
    <>
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        transition={{ delay: index * 0.02 }}
        className={cn(
          "grid grid-cols-12 gap-4 px-4 py-3 items-center transition-colors hover:bg-zinc-800/30",
          isSelected && "bg-orange-500/5",
        )}
      >
        {/* Checkbox */}
        <div className="col-span-1">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={onToggleSelect}
            className="rounded border-zinc-700 bg-zinc-800 text-orange-500 focus:ring-orange-500"
          />
        </div>

        {/* Keyword */}
        <div className="col-span-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {keyword.term}
              </p>
              {keyword.location.websiteUrl && (
                <p className="text-xs text-zinc-500 truncate">
                  {keyword.location.websiteUrl}
                </p>
              )}
            </div>
            {/* Mini Sparkline */}
            {keyword.history.length > 1 && (
              <Tooltip>
                <TooltipTrigger>
                  <MiniSparkline data={keyword.history} />
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t("seven_day_trend")}</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>

        {/* Location */}
        <div className="col-span-2">
          <Badge
            variant="outline"
            className="bg-zinc-800/50 border-zinc-700 text-zinc-300 text-xs truncate max-w-full"
          >
            {keyword.location.name}
          </Badge>
        </div>

        {/* Rank */}
        <div className="col-span-1 flex justify-center">
          {keyword.currentRank ? (
            <div
              className={cn(
                "flex items-center gap-1 px-2 py-1 rounded-md text-sm",
                rankStyle.bg,
                rankStyle.text,
              )}
            >
              {rankStyle.icon && <rankStyle.icon className="h-3 w-3" />}
              <span>#{keyword.currentRank}</span>
            </div>
          ) : (
            <span className="text-xs text-zinc-500">{t("rank_100_plus")}</span>
          )}
        </div>

        {/* Change */}
        <div className="col-span-1 flex justify-center">
          {change !== null ? (
            <div
              className={cn(
                "flex items-center gap-1 text-sm font-medium",
                change > 0
                  ? "text-green-400"
                  : change < 0
                    ? "text-red-400"
                    : "text-zinc-500",
              )}
            >
              {change > 0 ? (
                <>
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>+{change}</span>
                </>
              ) : change < 0 ? (
                <>
                  <TrendingDown className="h-3.5 w-3.5" />
                  <span>{change}</span>
                </>
              ) : (
                <>
                  <Minus className="h-3.5 w-3.5" />
                  <span>0</span>
                </>
              )}
            </div>
          ) : (
            <Minus className="h-4 w-4 text-zinc-600" />
          )}
        </div>

        {/* Last Checked */}
        <div className="col-span-2">
          <span className="text-xs text-zinc-500">{lastCheckText}</span>
        </div>

        {/* Actions */}
        <div className="col-span-1 flex justify-end gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRefresh}
                disabled={isRefreshing || isDeleting}
                className="h-8 w-8 text-zinc-400 hover:text-orange-400 hover:bg-orange-500/10"
              >
                <RefreshCw
                  className={cn("h-4 w-4", isRefreshing && "animate-spin")}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("check_live_rank")}</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                disabled={isRefreshing || isDeleting}
                className="h-8 w-8 text-zinc-400 hover:text-white"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  const query = encodeURIComponent(keyword.term);
                  window.open(
                    `https://www.google.com/search?q=${query}`,
                    "_blank",
                  );
                }}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                {t("search_on_google")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteDialogOpen(true)}
                className="text-red-400 focus:text-red-400 focus:bg-red-500/10"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {t("delete_keyword")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </motion.div>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-zinc-900 border-zinc-800">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("delete_keyword_title")}</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              {t("delete_keyword_desc", { term: keyword.term })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isDeleting}
              className="bg-zinc-800 border-zinc-700 hover:bg-zinc-700"
            >
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? t("deleting") : t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// Helper function for relative time
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function formatRelativeTime(date: Date, t: any): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return t("just_now");
  if (diffMins < 60) return t("minutes_ago", { count: diffMins });
  if (diffHours < 24) return t("hours_ago", { count: diffHours });
  if (diffDays < 7) return t("days_ago", { count: diffDays });

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
