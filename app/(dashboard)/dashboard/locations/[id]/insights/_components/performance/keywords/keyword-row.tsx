"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-row.tsx
// Renders an individual keyword row with impressions, share bar, and quick actions

import { motion } from "framer-motion";
import {
  BadgeCheck,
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
import { formatCount } from "@/lib/insights/format";
import { useLocale } from "next-intl";
import { KeywordProfileStatus } from "./keyword-profile-status";
import type { RelevanceTag } from "@/lib/insights/keyword-relevance";

// The relevance status colours the icon and the share bar; competitor and untagged rows are neutral.
const RELEVANCE_CONFIG = {
  brand: {
    bar: "bg-brand",
    icon: BadgeCheck,
    iconColor: "text-brand",
    label: "keyword_brand",
  },
  relevant: {
    bar: "bg-success-bg",
    icon: TrendingUp,
    iconColor: "text-success",
    label: "keyword_relevant",
  },
  location: {
    bar: "bg-warning-bg",
    icon: MapPin,
    iconColor: "text-warning",
    label: "keyword_location",
  },
  irrelevant: {
    bar: "bg-danger-bg",
    icon: AlertTriangle,
    iconColor: "text-danger",
    label: "keyword_irrelevant",
  },
  competitor: {
    bar: "bg-ui-6",
    icon: Eye,
    iconColor: "text-muted-foreground",
    label: "keyword_competitor",
  },
  default: {
    bar: "bg-ui-6",
    icon: null,
    iconColor: "",
    label: "",
  },
} as const;

interface KeywordRowProps {
  keyword: string;
  keywordId: string;
  impressions: number;
  percentage: number;
  rank: number;
  index: number;
  maxImpressions: number;
  relevance?: RelevanceTag;
  isBelowThreshold?: boolean;
  /** Whether the profile already uses this term, and where to add it (null = no suggestion). */
  inProfile: boolean;
  addHref: string | null;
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
  inProfile,
  addHref,
  onHide,
  onTagChange,
  t,
}: KeywordRowProps): React.JSX.Element {
  const locale = useLocale();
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
        "group relative flex items-center gap-3 p-3 rounded-lg transition-colors hover:bg-accent",
        relevance === "irrelevant" && "opacity-50 hover:opacity-80",
      )}
    >
      {/* Rank Number */}
      <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums shrink-0 bg-muted text-foreground">
        {rank}
      </div>

      {/* Keyword Info */}
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={cn(
                "text-sm font-medium truncate",
                relevance === "irrelevant"
                  ? "text-muted-foreground"
                  : "text-foreground",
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
            <span className="text-sm font-semibold text-foreground tabular-nums">
              {isBelowThreshold ? "< 15" : formatCount(impressions, locale)}
            </span>
            <span className="text-2xs text-muted-foreground font-medium w-8 text-end tabular-nums">
              {isBelowThreshold ? "—" : `${percentage}%`}
            </span>

            {/* Actions - visible on mobile/touch, hover on desktop, plus focus-visible */}
            <div className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex items-center gap-0.5 ms-1">
              {/* Tag Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="text-muted-foreground focus-visible:opacity-100"
                    aria-label={t("change_tag")}
                  >
                    <Tag className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem
                    onClick={() => onTagChange(keywordId, "brand")}
                    className="gap-2"
                  >
                    <BadgeCheck className="w-3.5 h-3.5 text-brand" />
                    <span>{t("keyword_brand")}</span>
                    {relevance === "brand" && (
                      <Check className="w-3.5 h-3.5 ms-auto text-brand" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      onTagChange(keywordId, "relevant");
                    }}
                    className="gap-2"
                  >
                    <TrendingUp className="w-3.5 h-3.5 text-success" />
                    <span>{t("keyword_relevant")}</span>
                    {relevance === "relevant" && (
                      <Check className="w-3.5 h-3.5 ms-auto text-success" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onTagChange(keywordId, "location")}
                    className="gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5 text-warning" />
                    <span>{t("keyword_location")}</span>
                    {relevance === "location" && (
                      <Check className="w-3.5 h-3.5 ms-auto text-warning" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      onTagChange(keywordId, "competitor");
                    }}
                    className="gap-2"
                  >
                    <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>{t("keyword_competitor")}</span>
                    {relevance === "competitor" && (
                      <Check className="w-3.5 h-3.5 ms-auto text-muted-foreground" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      onTagChange(keywordId, "irrelevant");
                    }}
                    className="gap-2"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-danger" />
                    <span>{t("keyword_irrelevant")}</span>
                    {relevance === "irrelevant" && (
                      <Check className="w-3.5 h-3.5 ms-auto text-danger" />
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
                      size="icon-xs"
                      className="text-muted-foreground hover:text-danger focus-visible:opacity-100"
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

        {/* The venue's own name is never something to add, so it carries no profile mark. */}
        {relevance !== "brand" && (
          <KeywordProfileStatus found={inProfile} addHref={addHref} />
        )}

        {/* Progress Bar (0 width for below threshold) */}
        <div className="h-1 bg-muted rounded-full overflow-hidden">
          <motion.div
            className={cn("h-full rounded-full", config.bar)}
            initial={{ width: 0 }}
            animate={{ width: `${barWidth}%` }}
            transition={{ duration: 0.6, delay: delay + 0.1, ease: "easeOut" }}
          />
        </div>
      </div>
    </motion.div>
  );
}
