"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-filters.tsx
// Filter tabs for filtering keywords by relevance tag and hidden status

import { Filter, TrendingUp, MapPin, Eye, AlertTriangle, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TagFilter, RelevanceCounts } from "./types";

interface KeywordFiltersProps {
  tagFilter: TagFilter;
  showHidden: boolean;
  relevanceCounts: RelevanceCounts;
  onFilterChange: (filter: TagFilter) => void;
  onShowHiddenChange: (show: boolean) => void;
  t: (key: string) => string;
}

export function KeywordFilters({
  tagFilter,
  showHidden,
  relevanceCounts,
  onFilterChange,
  onShowHiddenChange,
  t,
}: KeywordFiltersProps): React.JSX.Element {
  return (
    <div className="flex items-center gap-2 mt-4 flex-wrap">
      {/* All filter */}
      <button
        type="button"
        onClick={() => {
          onFilterChange("all");
          onShowHiddenChange(false);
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

      {/* Relevant */}
      {relevanceCounts.relevant > 0 && (
        <button
          type="button"
          onClick={() => {
            onFilterChange("relevant");
            onShowHiddenChange(false);
          }}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
            tagFilter === "relevant" && !showHidden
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

      {/* Location */}
      {relevanceCounts.location > 0 && (
        <button
          type="button"
          onClick={() => {
            onFilterChange("location");
            onShowHiddenChange(false);
          }}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
            tagFilter === "location" && !showHidden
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

      {/* Competitor */}
      {relevanceCounts.competitor > 0 && (
        <button
          type="button"
          onClick={() => {
            onFilterChange("competitor");
            onShowHiddenChange(false);
          }}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
            tagFilter === "competitor" && !showHidden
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

      {/* Irrelevant */}
      {relevanceCounts.irrelevant > 0 && (
        <button
          type="button"
          onClick={() => {
            onFilterChange("irrelevant");
            onShowHiddenChange(false);
          }}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
            tagFilter === "irrelevant" && !showHidden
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

      {/* Hidden */}
      {relevanceCounts.hidden > 0 && (
        <button
          type="button"
          onClick={() => {
            onShowHiddenChange(true);
            onFilterChange("all");
          }}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors",
            showHidden
              ? "bg-zinc-500/20 border border-border"
              : "bg-zinc-800/40 border border-border hover:bg-zinc-700/40",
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
  );
}
