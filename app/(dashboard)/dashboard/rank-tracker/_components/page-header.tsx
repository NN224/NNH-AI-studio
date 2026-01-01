// app/(dashboard)/dashboard/rank-tracker/_components/page-header.tsx
"use client";

import {
  Search,
  Plus,
  RefreshCw,
  LayoutGrid,
  List,
  MapPin,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  onAddClick: () => void;
  onRefreshAll: () => void;
  isRefreshing: boolean;
  keywordsCount: number;
  view?: "table" | "cards";
  onViewChange?: (view: "table" | "cards") => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  locationFilter?: string;
  onLocationChange?: (location: string) => void;
  locations?: { id: string; name: string }[];
}

export function PageHeader({
  onAddClick,
  onRefreshAll,
  isRefreshing,
  keywordsCount,
  view = "table",
  onViewChange,
  searchQuery = "",
  onSearchChange,
  locationFilter = "all",
  onLocationChange,
  locations = [],
}: PageHeaderProps) {
  return (
    <div className="space-y-4">
      {/* Title Row */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Rank Tracker</h1>
          <p className="text-sm text-zinc-400">
            Monitor your Google search positions
            {keywordsCount > 0 && (
              <span className="ml-2 text-zinc-500">• {keywordsCount} keywords</span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {keywordsCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRefreshAll}
              disabled={isRefreshing}
              className="gap-2 border-zinc-700 hover:bg-zinc-800"
            >
              {isRefreshing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Refresh All
            </Button>
          )}
          <Button
            size="sm"
            onClick={onAddClick}
            className="gap-2 bg-orange-500 hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" />
            Add Keyword
          </Button>
        </div>
      </div>

      {/* Filters Row */}
      {keywordsCount > 0 && onSearchChange && onLocationChange && onViewChange && (
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              placeholder="Search keywords..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-9 h-9 bg-zinc-900/50 border-zinc-800 focus:border-orange-500/50"
            />
          </div>

          {/* Location Filter */}
          {locations.length > 1 && (
            <Select value={locationFilter} onValueChange={onLocationChange}>
              <SelectTrigger className="w-[180px] h-9 bg-zinc-900/50 border-zinc-800">
                <MapPin className="h-4 w-4 mr-2 text-zinc-500" />
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {locations.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id}>
                    {loc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* View Toggle */}
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(v) => v && onViewChange(v as "table" | "cards")}
            className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-0.5"
          >
            <ToggleGroupItem
              value="table"
              aria-label="Table view"
              className={cn(
                "h-8 w-8 p-0 data-[state=on]:bg-zinc-700",
                view === "table" && "text-white"
              )}
            >
              <List className="h-4 w-4" />
            </ToggleGroupItem>
            <ToggleGroupItem
              value="cards"
              aria-label="Cards view"
              className={cn(
                "h-8 w-8 p-0 data-[state=on]:bg-zinc-700",
                view === "cards" && "text-white"
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      )}
    </div>
  );
}
