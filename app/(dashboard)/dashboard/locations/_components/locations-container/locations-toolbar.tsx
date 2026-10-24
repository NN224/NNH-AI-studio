"use client";

import { Search, List, Map as MapIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface LocationsToolbarProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  viewMode: "list" | "map";
  onViewModeChange: (mode: "list" | "map") => void;
}

export function LocationsToolbar({
  searchQuery,
  onSearchQueryChange,
  viewMode,
  onViewModeChange,
}: LocationsToolbarProps): React.JSX.Element {
  const t = useTranslations("locations");

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="relative w-full sm:w-72">
        <Search className="w-4 h-4 text-ui-6 absolute start-3 top-1/2 -translate-y-1/2" />
        <Input
          type="search"
          placeholder={t("search_locations")}
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          className="w-full ps-10"
        />
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center bg-ui-2 border border-border rounded-lg p-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onViewModeChange("list")}
            aria-pressed={viewMode === "list"}
          >
            <List className="h-4 w-4" />
            {t("list")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onViewModeChange("map")}
            aria-pressed={viewMode === "map"}
          >
            <MapIcon className="h-4 w-4" />
            {t("map")}
          </Button>
        </div>
      </div>
    </div>
  );
}
