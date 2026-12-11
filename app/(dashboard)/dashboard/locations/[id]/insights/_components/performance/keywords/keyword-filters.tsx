"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-filters.tsx
// Filter toggles for filtering keywords by relevance tag and hidden status

import {
  BadgeCheck,
  Filter,
  TrendingUp,
  MapPin,
  Eye,
  AlertTriangle,
  EyeOff,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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

// Icon colour is the relevance status; the venue's own name is brand orange; competitor and hidden carry no status.
const FILTERS: Array<{
  key: TagFilter | "hidden";
  icon: LucideIcon;
  labelKey: string;
  iconClass?: string;
}> = [
  { key: "all", icon: Filter, labelKey: "filter_all" },
  {
    key: "brand",
    icon: BadgeCheck,
    labelKey: "keyword_brand",
    iconClass: "text-brand",
  },
  {
    key: "relevant",
    icon: TrendingUp,
    labelKey: "keyword_relevant",
    iconClass: "text-success",
  },
  {
    key: "location",
    icon: MapPin,
    labelKey: "keyword_location",
    iconClass: "text-warning",
  },
  { key: "competitor", icon: Eye, labelKey: "keyword_competitor" },
  {
    key: "irrelevant",
    icon: AlertTriangle,
    labelKey: "keyword_irrelevant",
    iconClass: "text-danger",
  },
  { key: "hidden", icon: EyeOff, labelKey: "hidden" },
];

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
      {FILTERS.map(({ key, icon: Icon, labelKey, iconClass }) => {
        const isHidden = key === "hidden";
        const count = key === "all" ? null : relevanceCounts[key];
        if (count === 0) return null;
        const pressed = isHidden
          ? showHidden
          : tagFilter === key && !showHidden;
        return (
          <Button
            key={key}
            type="button"
            variant="outline"
            size="xs"
            aria-pressed={pressed}
            onClick={() => {
              onFilterChange(isHidden ? "all" : key);
              onShowHiddenChange(isHidden);
            }}
            className="gap-1.5"
          >
            <Icon
              className={cn("size-3", iconClass ?? "text-muted-foreground")}
            />
            <span className="text-caption font-medium">{t(labelKey)}</span>
            {count !== null && (
              <span className="text-2xs text-muted-foreground tabular-nums">
                {count}
              </span>
            )}
          </Button>
        );
      })}
    </div>
  );
}
