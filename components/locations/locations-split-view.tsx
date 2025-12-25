"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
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

  // Handle location selection from map
  const handleLocationSelect = (locationId: string | null) => {
    setSelectedLocationId(locationId);
    
    // Scroll to card if selected
    if (locationId) {
      const element = document.getElementById(`location-card-${locationId}`);
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-280px)] min-h-[500px]">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 mb-4">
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
      <div className="flex-1 flex gap-4 overflow-hidden">
        {/* Cards List */}
        <AnimatePresence mode="wait">
          {(viewMode === "split" || viewMode === "list") && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className={cn(
                "flex-shrink-0 overflow-hidden",
                viewMode === "split" ? "w-[380px]" : "w-full"
              )}
            >
              <ScrollArea className="h-full pr-3">
                <div className={cn(
                  "space-y-3 pb-4",
                  viewMode === "list" && "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 space-y-0"
                )}>
                  {filteredLocations.map((location, index) => (
                    <div
                      key={location.id}
                      id={`location-card-${location.id}`}
                      onMouseEnter={() => setHoveredLocationId(location.id)}
                      onMouseLeave={() => setHoveredLocationId(null)}
                      className={cn(
                        "transition-all duration-200",
                        selectedLocationId === location.id && "ring-2 ring-primary ring-offset-2 ring-offset-zinc-950 rounded-xl",
                        hoveredLocationId === location.id && selectedLocationId !== location.id && "ring-1 ring-primary/50 ring-offset-1 ring-offset-zinc-950 rounded-xl"
                      )}
                    >
                      <LocationCard location={location} index={index} />
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Map */}
        <AnimatePresence mode="wait">
          {(viewMode === "split" || viewMode === "map") && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex-1 min-w-0"
            >
              <LocationsMap
                locations={filteredLocations}
                selectedLocationId={selectedLocationId || hoveredLocationId}
                onLocationSelect={handleLocationSelect}
                onLocationHover={setHoveredLocationId}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty State */}
        {filteredLocations.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-zinc-900/30"
          >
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
          </motion.div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
        <span>
          Showing {filteredLocations.length} of {locations.length} location{locations.length !== 1 ? "s" : ""}
        </span>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> 4.5+
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-yellow-500" /> 3.5-4.4
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-red-500" /> &lt;3.5
          </span>
        </div>
      </div>
    </div>
  );
}
