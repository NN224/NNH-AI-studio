"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-filters.tsx
// Filter tabs for filtering keywords by relevance tag and hidden status

import { Filter, TrendingUp, MapPin, Eye, AlertTriangle, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      <Button
        type="button"
        variant="outline"
        size="xs"
        aria-pressed={tagFilter === "all" && !showHidden}
        onClick={() => {
          onFilterChange("all");
          onShowHiddenChange(false);
        }}
        className="gap-1.5"
      >
        <Filter className="size-3 text-ui-7" />
        <span className="text-caption text-ui-8 font-medium">
          {t("filter_all")}
        </span>
      </Button>

      {/* Relevant */}
      {relevanceCounts.relevant > 0 && (
        <Button
          type="button"
          variant="outline"
          size="xs"
          aria-pressed={tagFilter === "relevant" && !showHidden}
          onClick={() => {
            onFilterChange("relevant");
            onShowHiddenChange(false);
          }}
          className="gap-1.5"
        >
          <TrendingUp className="size-3 text-emerald-400" />
          <span className="text-caption text-emerald-300 font-medium">
            {t("keyword_relevant")}
          </span>
          <span className="text-2xs text-emerald-400/60 font-mono">
            {relevanceCounts.relevant}
          </span>
        </Button>
      )}

      {/* Location */}
      {relevanceCounts.location > 0 && (
        <Button
          type="button"
          variant="outline"
          size="xs"
          aria-pressed={tagFilter === "location" && !showHidden}
          onClick={() => {
            onFilterChange("location");
            onShowHiddenChange(false);
          }}
          className="gap-1.5"
        >
          <MapPin className="size-3 text-amber-400" />
          <span className="text-caption text-amber-300 font-medium">
            {t("keyword_location")}
          </span>
          <span className="text-2xs text-amber-400/60 font-mono">
            {relevanceCounts.location}
          </span>
        </Button>
      )}

      {/* Competitor */}
      {relevanceCounts.competitor > 0 && (
        <Button
          type="button"
          variant="outline"
          size="xs"
          aria-pressed={tagFilter === "competitor" && !showHidden}
          onClick={() => {
            onFilterChange("competitor");
            onShowHiddenChange(false);
          }}
          className="gap-1.5"
        >
          <Eye className="size-3 text-purple-400" />
          <span className="text-caption text-purple-300 font-medium">
            {t("keyword_competitor")}
          </span>
          <span className="text-2xs text-purple-400/60 font-mono">
            {relevanceCounts.competitor}
          </span>
        </Button>
      )}

      {/* Irrelevant */}
      {relevanceCounts.irrelevant > 0 && (
        <Button
          type="button"
          variant="outline"
          size="xs"
          aria-pressed={tagFilter === "irrelevant" && !showHidden}
          onClick={() => {
            onFilterChange("irrelevant");
            onShowHiddenChange(false);
          }}
          className="gap-1.5"
        >
          <AlertTriangle className="size-3 text-red-400" />
          <span className="text-caption text-red-300 font-medium">
            {t("keyword_irrelevant")}
          </span>
          <span className="text-2xs text-red-400/60 font-mono">
            {relevanceCounts.irrelevant}
          </span>
        </Button>
      )}

      {/* Hidden */}
      {relevanceCounts.hidden > 0 && (
        <Button
          type="button"
          variant="outline"
          size="xs"
          aria-pressed={showHidden}
          onClick={() => {
            onShowHiddenChange(true);
            onFilterChange("all");
          }}
          className="gap-1.5"
        >
          <EyeOff className="size-3 text-ui-7" />
          <span className="text-caption text-ui-8 font-medium">
            {t("hidden")}
          </span>
          <span className="text-2xs text-ui-7/60 font-mono">
            {relevanceCounts.hidden}
          </span>
        </Button>
      )}
    </div>
  );
}
