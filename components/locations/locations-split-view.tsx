"use client";

import { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { Search, MapPin, List, Map as MapIcon, Star, MessageSquare, Phone, Globe, Clock, Info, CheckCircle2, AlertCircle, ImageIcon, Brain, TrendingUp, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { type LocationData, type ServiceArea } from "./location-card";
import { LocationsMap } from "./locations-map";
import { ScrollArea } from "@/components/ui/scroll-area";
import { calculateProfileStrength } from "@/lib/seo/profile-score";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import Link from "next/link";
import Image from "next/image";

interface LocationsSplitViewProps {
  locations: LocationData[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

interface RegularHours {
  periods?: Array<{
    openDay: string;
    closeDay: string;
    openTime?: { hours?: number; minutes?: number };
    closeTime?: { hours?: number; minutes?: number };
  }> | null;
}

// Get Open/Closed status
function getOpenStatus(regularHours: RegularHours | null | undefined): { isOpen: boolean; text: string } | null {
  if (!regularHours?.periods?.length) return null;

  const now = new Date();
  const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const today = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayPeriods = regularHours.periods.filter((p) => p.openDay === today);
  if (todayPeriods.length === 0) return { isOpen: false, text: "Closed today" };

  for (const period of todayPeriods) {
    const openHours = period.openTime?.hours ?? 0;
    const openMinutes = period.openTime?.minutes ?? 0;
    const closeHours = period.closeTime?.hours ?? 24;
    const closeMinutes = period.closeTime?.minutes ?? 0;
    
    const openTime = openHours * 60 + openMinutes;
    const closeTime = closeHours * 60 + closeMinutes;

    if (openHours === 0 && closeHours === 24) {
      return { isOpen: true, text: "Open 24h" };
    }

    if (currentMinutes >= openTime && currentMinutes < closeTime) {
      const closeFormatted = `${closeHours > 12 ? closeHours - 12 : closeHours}:${closeMinutes.toString().padStart(2, '0')} ${closeHours >= 12 ? 'PM' : 'AM'}`;
      return { isOpen: true, text: `Closes ${closeFormatted}` };
    }
  }

  return { isOpen: false, text: "Closed" };
}

interface Address {
  addressLines?: string[] | null;
  locality?: string | null;
}

function formatAddress(address: Address | null | undefined, serviceArea?: ServiceArea): string {
  // Service Area Business (no physical address)
  if (serviceArea && !address) {
    if (serviceArea.businessType === "CUSTOMER_LOCATION_ONLY") {
      const places = serviceArea.places?.placeInfos;
      if (places?.length) {
        return `Serves: ${places.map((p) => p.placeName).join(", ")}`;
      }
      return "Service Area Business";
    }
  }
  
  if (!address) return "No address";
  const parts: string[] = [];
  if (address.addressLines?.[0]) parts.push(address.addressLines[0]);
  if (address.locality) parts.push(address.locality);
  return parts.length > 0 ? parts.join(", ") : "No address";
}

// Expanded Location Card for Split View
function LocationDetailCard({ location }: { location: LocationData }) {
  const rating = location.averageRating ? parseFloat(location.averageRating) : 0;
  const profileScore = calculateProfileStrength(location);
  const openStatus = getOpenStatus(location.regularHours);

  const getScoreColor = (score: number) => {
    if (score >= 85) return "text-emerald-400 bg-emerald-500/10";
    if (score >= 70) return "text-green-400 bg-green-500/10";
    if (score >= 50) return "text-yellow-400 bg-yellow-500/10";
    return "text-red-400 bg-red-500/10";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 85) return "Excellent";
    if (score >= 70) return "Good";
    if (score >= 50) return "Fair";
    return "Needs Work";
  };

  const getRatingColor = (r: number) => {
    if (r >= 4.5) return "text-emerald-400";
    if (r >= 4.0) return "text-green-400";
    if (r >= 3.5) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <Link href={`/dashboard/locations/${location.id}`} className="block h-full">
      <div className="h-full rounded-xl border border-white/10 bg-zinc-900/80 overflow-hidden hover:border-primary/50 transition-all duration-300 flex flex-col">
        {/* Cover Image */}
        <div className="relative h-32 bg-gradient-to-br from-zinc-800 to-zinc-900 flex-shrink-0">
          {location.metadata?.coverUrl ? (
            <Image
              src={location.metadata.coverUrl}
              alt={location.locationName}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent" />
          
          {/* Logo */}
          <div className="absolute -bottom-8 left-4">
            <div className="w-16 h-16 rounded-xl border-2 border-zinc-800 bg-zinc-900 overflow-hidden shadow-xl">
              {location.metadata?.logoUrl ? (
                <Image
                  src={location.metadata.logoUrl}
                  alt={location.locationName}
                  width={64}
                  height={64}
                  className="object-cover w-full h-full"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/30 to-primary/10 text-2xl font-bold text-primary">
                  {location.locationName.charAt(0)}
                </div>
              )}
            </div>
          </div>

          {/* Score Badge */}
          <div className={cn("absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold", getScoreColor(profileScore.score))}>
            {getScoreLabel(profileScore.score)}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-4 pt-10 flex flex-col">
          {/* Title & Category */}
          <div className="mb-3">
            <h3 className="font-semibold text-white text-base leading-tight line-clamp-2 mb-1">
              {location.locationName}
            </h3>
            {location.primaryCategory && (
              <span className="text-xs text-zinc-500">{location.primaryCategory}</span>
            )}
          </div>

          {/* Rating & Reviews */}
          <div className="flex items-center gap-4 mb-3">
            <div className="flex items-center gap-1.5">
              <Star className={cn("h-4 w-4 fill-current", getRatingColor(rating))} />
              <span className={cn("font-semibold", getRatingColor(rating))}>
                {rating > 0 ? rating.toFixed(1) : "—"}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-zinc-400">
              <MessageSquare className="h-3.5 w-3.5" />
              <span className="text-sm">{location.totalReviewCount ?? 0} reviews</span>
            </div>
          </div>

          {/* Address */}
          <div className="flex items-start gap-2 mb-3 text-zinc-400">
            <MapPin className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span className="text-sm line-clamp-2">{formatAddress(location.address, (location as LocationData & { serviceArea?: ServiceArea }).serviceArea)}</span>
          </div>

          {/* Open Status */}
          {openStatus && (
            <div className="flex items-center gap-2 mb-3">
              <Clock className="h-4 w-4 text-zinc-500" />
              <div className="flex items-center gap-2">
                <span className={cn(
                  "w-2 h-2 rounded-full",
                  openStatus.isOpen ? "bg-emerald-500 animate-pulse" : "bg-red-500"
                )} />
                <span className={cn(
                  "text-sm font-medium",
                  openStatus.isOpen ? "text-emerald-400" : "text-red-400"
                )}>
                  {openStatus.text}
                </span>
              </div>
            </div>
          )}

          {/* Contact Info */}
          <div className="space-y-2 mb-4">
            {location.phone && (
              <div className="flex items-center gap-2 text-zinc-400">
                <Phone className="h-3.5 w-3.5" />
                <span className="text-sm">{location.phone}</span>
              </div>
            )}
            {location.websiteUrl && (
              <div className="flex items-center gap-2 text-zinc-400">
                <Globe className="h-3.5 w-3.5" />
                <span className="text-sm truncate">{location.websiteUrl.replace(/^https?:\/\//, '').split('/')[0]}</span>
              </div>
            )}
          </div>

          {/* Profile Score */}
          <div className="mt-auto">
            <HoverCard openDelay={200} closeDelay={100}>
              <HoverCardTrigger asChild>
                <div className="cursor-help">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-zinc-500 flex items-center gap-1">
                      Profile Score
                      <Info className="w-3 h-3 text-zinc-600" />
                    </span>
                    <span className={cn("text-xs font-semibold", getScoreColor(profileScore.score).split(' ')[0])}>
                      {profileScore.score}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${profileScore.score}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className={cn(
                        "h-full rounded-full",
                        profileScore.score >= 85 ? "bg-emerald-500" :
                        profileScore.score >= 70 ? "bg-green-500" :
                        profileScore.score >= 50 ? "bg-yellow-500" : "bg-red-500"
                      )}
                    />
                  </div>
                </div>
              </HoverCardTrigger>
              <HoverCardContent 
                side="right" 
                align="start" 
                className="w-72 p-0 bg-zinc-900 border-zinc-800"
              >
                <div className="p-3 border-b border-zinc-800">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white">SEO Profile Score</span>
                    <span className={cn("text-lg font-bold", getScoreColor(profileScore.score).split(' ')[0])}>{profileScore.score}%</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1">Based on Google Business Profile SEO factors</p>
                </div>
                <div className="p-2 max-h-[200px] overflow-y-auto">
                  {profileScore.breakdown.map((item) => (
                    <div key={item.field} className="flex items-center gap-2 py-1.5 px-1">
                      {item.completed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      )}
                      <span className={`text-xs flex-1 ${item.completed ? 'text-zinc-400' : 'text-zinc-500'}`}>
                        {item.field}
                      </span>
                      <span className={`text-[10px] font-mono ${item.completed ? 'text-emerald-500' : 'text-zinc-600'}`}>
                        {item.earned}/{item.weight}
                      </span>
                    </div>
                  ))}
                </div>
                {profileScore.missingFields.length > 0 && (
                  <div className="p-2 border-t border-zinc-800 bg-zinc-900/50">
                    <p className="text-[10px] text-zinc-500">💡 Complete missing fields to improve your score</p>
                  </div>
                )}
              </HoverCardContent>
            </HoverCard>
          </div>

          {/* Quick Action Buttons */}
          <div className="mt-4 pt-3 border-t border-white/5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-zinc-500">Quick Actions</span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg bg-white/5 text-zinc-400 hover:bg-primary/20 hover:text-primary"
                  onClick={(e) => {
                    e.preventDefault();
                    window.location.href = `/dashboard/locations/${location.id}/media`;
                  }}
                  title="Media Library"
                >
                  <ImageIcon className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg bg-white/5 text-zinc-400 hover:bg-primary/20 hover:text-primary"
                  onClick={(e) => {
                    e.preventDefault();
                    window.location.href = `/dashboard/locations/${location.id}/brand-dna`;
                  }}
                  title="Brand DNA"
                >
                  <Brain className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg bg-white/5 text-zinc-400 hover:bg-primary/20 hover:text-primary"
                  onClick={(e) => {
                    e.preventDefault();
                    window.location.href = `/dashboard/locations/${location.id}/rank-tracker`;
                  }}
                  title="SEO Rank Tracker"
                >
                  <TrendingUp className="h-4 w-4" />
                </Button>
                {location.metadata?.mapsUri && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-lg bg-white/5 text-zinc-400 hover:bg-primary/20 hover:text-primary"
                    onClick={(e) => {
                      e.preventDefault();
                      if (location.metadata?.mapsUri) {
                        window.open(location.metadata.mapsUri, '_blank');
                      }
                    }}
                    title="View on Google Maps"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function LocationsSplitView({ 
  locations, 
  searchQuery, 
  onSearchChange 
}: LocationsSplitViewProps) {
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const [hoveredLocationId, setHoveredLocationId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");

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

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex-shrink-0 flex items-center justify-between gap-4 mb-4">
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

        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-900/50 p-1">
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
        {/* List View - Grid of Cards */}
        {viewMode === "list" && (
          <div className="flex-1 overflow-hidden">
            <ScrollArea className="h-full pr-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
                {filteredLocations.length === 0 ? (
                  <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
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
                  filteredLocations.map((location) => (
                    <div
                      key={location.id}
                      id={`location-card-${location.id}`}
                      onMouseEnter={() => handleLocationHover(location.id)}
                      onMouseLeave={() => handleLocationHover(null)}
                      className={cn(
                        "transition-all duration-200 rounded-xl",
                        selectedLocationId === location.id && "ring-2 ring-primary ring-offset-2 ring-offset-zinc-950"
                      )}
                    >
                      <LocationDetailCard location={location} />
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        )}

        {/* Map */}
        {viewMode === "map" && filteredLocations.length > 0 && (
          <div className="flex-1 min-w-0">
            <LocationsMap
              locations={filteredLocations}
              selectedLocationId={selectedLocationId || hoveredLocationId}
              onLocationSelect={handleLocationSelect}
              onLocationHover={handleLocationHover}
            />
          </div>
        )}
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
