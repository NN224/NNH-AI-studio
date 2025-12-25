"use client";

import { useState, useMemo, useCallback } from "react";
import { Search, MapPin, List, Map as MapIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LocationCard, type LocationData } from "./location-card";
import { LocationsMap } from "./locations-map";
import { ScrollArea } from "@/components/ui/scroll-area";

interface LocationsSplitViewProps {
  locations: LocationData[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function LocationsSplitView({ 
  locations, 
  searchQuery, 
  onSearchChange 
}: LocationsSplitViewProps) {
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const [hoveredLocationId, setHoveredLocationId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"split" | "list" | "map">("split");

  // Filter locations based on search
  const filteredLocations = useMemo(() => {
    if (!searchQuery.trim()) return locations;
    const query = searchQuery.toLowerCase();
    return locations.filter(
      (location) =>
        location.locationName.toLowerCase().includes(query) ||
        location.storeCode?.toLowerCase().includes(query) ||
        location.primaryCategory?.toLowerCase().includes(query)
    );
  }, [locations, searchQuery]);

  // Stable callbacks
  const handleLocationSelect = useCallback((locationId: string | null) => {
    setSelectedLocationId(locationId);
    if (locationId) {
      const element = document.getElementById(`location-card-${locationId}`);
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  const handleLocationHover = useCallback((locationId: string | null) => {
    setHoveredLocationId(locationId);
  }, []);

  const showCards = viewMode === "split" || viewMode === "list";
  const showMap = viewMode === "split" || viewMode === "map";

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex-shrink-0 flex items-center justify-between gap-4 mb-4">
        {/* Search */}
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <Input
            type="search"
            placeholder="Search locations..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-10 border-white/10 bg-zinc-900/50 pl-10 text-white placeholder:text-zinc-500 focus-visible:border-primary focus-visible:ring-primary/50"
          />
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-900/50 p-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode("split")}
            className={cn(
              "h-8 px-3 gap-1.5",
              viewMode === "split" 
                ? "bg-primary/20 text-primary" 
                : "text-zinc-400 hover:text-white hover:bg-white/5"
            )}
          >
            <div className="flex gap-0.5">
              <List className="h-3.5 w-3.5" />
              <MapIcon className="h-3.5 w-3.5" />
            </div>
            <span className="hidden sm:inline">Split</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode("list")}
            className={cn(
              "h-8 px-3 gap-1.5",
              viewMode === "list" 
                ? "bg-primary/20 text-primary" 
                : "text-zinc-400 hover:text-white hover:bg-white/5"
            )}
          >
            <List className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">List</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode("map")}
            className={cn(
              "h-8 px-3 gap-1.5",
              viewMode === "map" 
                ? "bg-primary/20 text-primary" 
                : "text-zinc-400 hover:text-white hover:bg-white/5"
            )}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Map</span>
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex gap-4 overflow-hidden min-h-0">
        {/* Cards List - Always rendered, hidden with CSS */}
        <div 
          className={cn(
            "flex-shrink-0 overflow-hidden transition-all duration-300",
            showCards ? "opacity-100" : "opacity-0 w-0 pointer-events-none",
            viewMode === "split" ? "w-[400px]" : viewMode === "list" ? "w-full" : "w-0"
          )}
        >
          <ScrollArea className="h-full pr-3">
            <div className={cn(
              "pb-4",
              viewMode === "split" 
                ? "space-y-3" 
                : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            )}>
              {filteredLocations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <MapPin className="h-12 w-12 text-zinc-600 mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">No Results Found</h3>
                  <p className="text-sm text-zinc-400 mb-4">
                    No locations match &quot;{searchQuery}&quot;
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => onSearchChange("")}
                    className="border-white/10 text-zinc-300 hover:bg-white/5"
                  >
                    Clear Search
                  </Button>
                </div>
              ) : (
                filteredLocations.map((location, index) => (
                  <div
                    key={location.id}
                    id={`location-card-${location.id}`}
                    onMouseEnter={() => handleLocationHover(location.id)}
                    onMouseLeave={() => handleLocationHover(null)}
                    className={cn(
                      "transition-all duration-200 rounded-xl",
                      selectedLocationId === location.id && "ring-2 ring-primary ring-offset-2 ring-offset-zinc-950",
                      hoveredLocationId === location.id && selectedLocationId !== location.id && "ring-1 ring-primary/50 ring-offset-1 ring-offset-zinc-950"
                    )}
                  >
                    <LocationCard location={location} index={index} />
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Map - Always rendered, hidden with CSS */}
        <div 
          className={cn(
            "flex-1 min-w-0 transition-all duration-300",
            showMap && filteredLocations.length > 0 ? "opacity-100" : "opacity-0 pointer-events-none absolute -left-[9999px]"
          )}
        >
          <LocationsMap
            locations={filteredLocations}
            selectedLocationId={selectedLocationId || hoveredLocationId}
            onLocationSelect={handleLocationSelect}
            onLocationHover={handleLocationHover}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex-shrink-0 mt-3 flex items-center justify-between text-xs text-zinc-500">
        <span>
          Showing {filteredLocations.length} of {locations.length} location{locations.length !== 1 ? "s" : ""}
        </span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> 4.5+
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-yellow-500" /> 3.5-4.4
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-500" /> &lt;3.5
          </span>
        </div>
      </div>
    </div>
  );
}
