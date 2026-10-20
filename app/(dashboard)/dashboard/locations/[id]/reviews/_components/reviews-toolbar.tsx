"use client";

import React from "react";
import { Search, CheckSquare, ArrowUpDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  CustomSelectContent as SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SortBy } from "../_types";

interface ReviewsToolbarProps {
  filter: "all" | "pending" | "replied" | "negative";
  onFilterChange: (f: "all" | "pending" | "replied" | "negative") => void;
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

  return (
    <div className="px-4 py-3 border-b border-border flex items-center justify-between flex-wrap gap-3">
      {/* Title & Filters */}
      <div className="flex items-center gap-3">
        <h3 className="text-white font-semibold text-sm">{t("all_reviews")}</h3>

        <div
          className="flex bg-zinc-800/60 rounded-lg p-0.5 border border-border"
          role="tablist"
          aria-label={t("review_filters")}
        >
          {(["all", "pending", "replied", "negative"] as const).map((f) => {
            const label =
              f === "all"
                ? t("filter_all_label")
                : f === "pending"
                  ? t("filter_pending_label")
                  : f === "replied"
                    ? t("filter_replied_label")
                    : t("filter_negative_label");
            return (
              <button
                key={f}
                type="button"
                onClick={() => onFilterChange(f)}
                role="tab"
                aria-selected={filter === f}
                aria-label={label}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded-md transition-colors",
                  filter === f
                    ? "bg-zinc-700 text-white shadow-sm"
                    : "text-zinc-400 hover:text-white",
                )}
              >
                {f === "negative" && (
                  <span
                    className="w-1.5 h-1.5 bg-red-400 rounded-full inline-block me-1"
                    aria-hidden="true"
                  />
                )}
                {f === "all"
                  ? t("all")
                  : f === "pending"
                    ? t("pending")
                    : f === "replied"
                      ? t("replied")
                      : t("negative_stars")}
              </button>
            );
          })}
        </div>
      </div>

      {/* Actions: Select toggle, search, sort */}
      <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
        <Button
          variant={selectionMode ? "default" : "outline"}
          size="sm"
          onClick={onToggleSelectionMode}
          className={cn(
            "text-xs gap-1.5 h-8",
            selectionMode
              ? "bg-primary text-black hover:bg-primary/90"
              : "border-border text-zinc-300 hover:bg-zinc-800",
          )}
        >
          <CheckSquare className="w-3.5 h-3.5" />
          <span>{t("select")}</span>
        </Button>

        {/* Search input with RTL-safe start/ps positioning and iOS zoom fix */}
        <div className="relative flex-1 min-w-[8rem] sm:flex-none">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute start-2.5 top-1/2 -translate-y-1/2" />
          <Input
            type="text"
            placeholder={t("search")}
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            className="w-full sm:w-44 bg-zinc-800/50 border-border rounded-lg ps-8 pe-3 py-1.5 text-sm sm:text-xs text-white placeholder-zinc-500"
          />
        </div>

        {/* Sort dropdown with iOS zoom fix */}
        <Select
          value={sortBy}
          onValueChange={(v) => onSortByChange(v as SortBy)}
        >
          <SelectTrigger className="w-full sm:w-[140px] h-8 bg-zinc-800/50 border-border text-sm sm:text-xs text-zinc-300">
            <ArrowUpDown className="w-3 h-3 me-1.5 text-zinc-500" />
            <SelectValue placeholder={t("sort_by")} />
          </SelectTrigger>
          <SelectContent>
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
