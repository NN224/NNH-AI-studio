"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-row.tsx
// Renders an individual keyword row with impressions, share bar, and quick actions

import { motion } from "framer-motion";
import {
  TrendingUp,
  MapPin,
  AlertTriangle,
  Eye,
  EyeOff,
  Tag,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";
import type { RelevanceTag } from "./types";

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

export interface KeywordRowProps {
  keyword: string;
  keywordId: string;
  impressions: number;
  percentage: number;
  rank: number;
  index: number;
  maxImpressions: number;
  relevance?: RelevanceTag;
  isBelowThreshold?: boolean;
  onHide: (keywordId: string) => void;
  onTagChange: (keywordId: string, tag: RelevanceTag) => void;
  t: (key: string) => string;
}

export function KeywordRow({
  keyword,
  keywordId,
  impressions,
  percentage,
  rank,
  index,
  maxImpressions,
  relevance,
  isBelowThreshold = false,
  onHide,
  onTagChange,
  t,
}: KeywordRowProps): React.JSX.Element {
  // Below-threshold searches are excluded from share bars
  const barWidth =
    isBelowThreshold || maxImpressions <= 0
      ? 0
      : (impressions / maxImpressions) * 100;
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
              {isBelowThreshold ? "< 15" : impressions.toLocaleString()}
            </span>
            <span className="text-[10px] text-zinc-600 font-medium w-8 text-end tabular-nums">
              {isBelowThreshold ? "—" : `${percentage}%`}
            </span>

            {/* Actions - visible on mobile/touch, hover on desktop, plus focus-visible */}
            <div className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex items-center gap-0.5 ms-1">
              {/* Tag Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 text-zinc-500 hover:text-zinc-300 focus-visible:opacity-100 focus-visible:ring-1 focus-visible:ring-zinc-400"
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
                      <Check className="w-3.5 h-3.5 ms-auto text-emerald-400" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onTagChange(keywordId, "location")}
                    className="gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t("keyword_location")}</span>
                    {relevance === "location" && (
                      <Check className="w-3.5 h-3.5 ms-auto text-amber-400" />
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
                      <Check className="w-3.5 h-3.5 ms-auto text-purple-400" />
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
                      <Check className="w-3.5 h-3.5 ms-auto text-red-400" />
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
                      className="h-6 w-6 p-0 text-zinc-500 hover:text-red-400 focus-visible:opacity-100 focus-visible:ring-1 focus-visible:ring-red-400"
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

        {/* Progress Bar (0 width for below threshold) */}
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
