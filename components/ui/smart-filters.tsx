/**
 * Smart Filters
 * Intelligent filter bar with quick filters and advanced options
 */

"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Filter, Search, X, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

export interface QuickFilter {
  id: string;
  label: string;
  count?: number;
  active?: boolean;
}

export interface SmartFiltersProps {
  quickFilters?: QuickFilter[];
  onQuickFilterChange?: (filterId: string) => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  sortOptions?: Array<{ value: string; label: string }>;
  sortValue?: string;
  onSortChange?: (value: string) => void;
  showAdvanced?: boolean;
  onAdvancedToggle?: () => void;
  activeFiltersCount?: number;
  onClearAll?: () => void;
  className?: string;
}

export function SmartFilters({
  quickFilters = [],
  onQuickFilterChange,
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search...",
  sortOptions = [],
  sortValue,
  onSortChange,
  showAdvanced: _showAdvanced = false,
  onAdvancedToggle,
  activeFiltersCount = 0,
  onClearAll,
  className,
}: SmartFiltersProps) {
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Quick Filters */}
      {quickFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-white/50" />
          {quickFilters.map((filter) => (
            <Button
              key={filter.id}
              variant={filter.active ? "default" : "outline"}
              size="sm"
              onClick={() => onQuickFilterChange?.(filter.id)}
              className={cn(
                "gap-2 transition-all",
                filter.active
                  ? "bg-purple-500 hover:bg-purple-600 text-white"
                  : "border-white/20 bg-white/5 text-white hover:bg-white/10",
              )}
            >
              {filter.label}
              {typeof filter.count === "number" && (
                <Badge
                  variant="secondary"
                  className={cn(
                    "ml-1 px-1.5 py-0",
                    filter.active
                      ? "bg-white/20 text-white"
                      : "bg-white/10 text-white/70",
                  )}
                >
                  {filter.count}
                </Badge>
              )}
            </Button>
          ))}
        </div>
      )}

      {/* Search & Sort Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
          <Input
            value={searchValue}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder={searchPlaceholder}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            className={cn(
              "pl-9 pr-9 border-white/20 bg-white/5 text-white placeholder:text-white/40",
              "focus:border-purple-500/50 focus:bg-white/10 transition-all",
              isSearchFocused && "ring-2 ring-purple-500/20",
            )}
          />
          {searchValue && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSearchChange?.("")}
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0 text-white/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Sort */}
        {sortOptions.length > 0 && (
          <Select value={sortValue} onValueChange={onSortChange}>
            <SelectTrigger className="w-full sm:w-48 border-white/20 bg-white/5 text-white">
              <SelectValue placeholder="Sort by..." />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Advanced Filters Toggle */}
        {onAdvancedToggle && (
          <Button
            variant="outline"
            size="default"
            onClick={onAdvancedToggle}
            className="gap-2 border-white/20 bg-white/5 text-white hover:bg-white/10"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Advanced
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="bg-purple-500 text-white">
                {activeFiltersCount}
              </Badge>
            )}
          </Button>
        )}

        {/* Clear All */}
        {activeFiltersCount > 0 && onClearAll && (
          <Button
            variant="ghost"
            size="default"
            onClick={onClearAll}
            className="text-white/70 hover:text-white"
          >
            Clear all
          </Button>
        )}
      </div>
    </div>
  );
}
