"use client";

import React from "react";
import { Search, CheckSquare, ArrowUpDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ReviewsFilter } from "@/app/data/reviews";
import type { SortBy } from "../_types";

interface ReviewsToolbarProps {
  filter: ReviewsFilter;
  onFilterChange: (f: ReviewsFilter) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  sortBy: SortBy;
  onSortByChange: (s: SortBy) => void;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
}

export function ReviewsToolbar({
  filter,
  onFilterChange,
  searchQuery,
  onSearchQueryChange,
  sortBy,
  onSortByChange,
  selectionMode,
  onToggleSelectionMode,
}: ReviewsToolbarProps): React.JSX.Element {
  const t = useTranslations("reviews_page");

  const filters: Array<{ id: ReviewsFilter; label: string; text: string }> = [
    { id: "all", label: t("filter_all_label"), text: t("all") },
    { id: "pending", label: t("filter_pending_label"), text: t("pending") },
    { id: "replied", label: t("filter_replied_label"), text: t("replied") },
    {
      id: "negative",
      label: t("filter_negative_label"),
      text: t("negative_stars"),
    },
  ];

  return (
    <div className="px-4 py-3 border-b border-border flex items-center justify-between flex-wrap gap-3">
      {/* Title & Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-ui-12 font-semibold text-sm">{t("all_reviews")}</h3>

        <div
          className="flex flex-wrap gap-1"
          role="group"
          aria-label={t("review_filters")}
        >
          {filters.map((f) => (
            <Button
              key={f.id}
              type="button"
              variant="outline"
              size="xs"
              onClick={() => onFilterChange(f.id)}
              aria-pressed={
                filter === f.id ||
                (filter === "negative_pending" &&
                  (f.id === "negative" || f.id === "pending"))
              }
              aria-label={f.label}
            >
              {f.id === "negative" && (
                <span
                  className="w-1.5 h-1.5 bg-danger-bg rounded-full inline-block"
                  aria-hidden="true"
                />
              )}
              {f.text}
            </Button>
          ))}
        </div>
      </div>

      {/* Actions: Select toggle, search, sort */}
      <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onToggleSelectionMode}
          aria-pressed={selectionMode}
          className="text-xs"
        >
          <CheckSquare className="w-3.5 h-3.5" />
          <span>{t("select")}</span>
        </Button>

        {/* Search input with RTL-safe start/ps positioning and iOS zoom fix */}
        <div className="relative flex-1 min-w-[8rem] sm:flex-none">
          <Search className="w-3.5 h-3.5 text-ui-6 absolute start-2.5 top-1/2 -translate-y-1/2" />
          <Input
            type="text"
            placeholder={t("search")}
            aria-label={t("search")}
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            className="h-8 w-full sm:w-44 ps-8 pe-3 text-sm sm:text-xs"
          />
        </div>

        {/* Sort dropdown with iOS zoom fix */}
        <Select
          value={sortBy}
          onValueChange={(v) => onSortByChange(v as SortBy)}
        >
          <SelectTrigger
            aria-label={t("sort_by")}
            className="w-full sm:w-[140px] h-8 text-sm sm:text-xs"
          >
            <ArrowUpDown className="w-3 h-3 text-ui-6" />
            <SelectValue placeholder={t("sort_by")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="priority" className="text-xs">
              {t("sort_priority")}
            </SelectItem>
            <SelectItem value="date_desc" className="text-xs">
              {t("sort_date_newest")}
            </SelectItem>
            <SelectItem value="date_asc" className="text-xs">
              {t("sort_date_oldest")}
            </SelectItem>
            <SelectItem value="rating_desc" className="text-xs">
              {t("sort_rating_high")}
            </SelectItem>
            <SelectItem value="rating_asc" className="text-xs">
              {t("sort_rating_low")}
            </SelectItem>
            <SelectItem value="pending_first" className="text-xs">
              {t("sort_pending_first")}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
