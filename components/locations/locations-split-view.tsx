"use client";

import { useState, useMemo, useCallback } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  Search,
  MapPin,
  List,
  Map as MapIcon,
  Star,
  MessageSquare,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { type LocationData, type ServiceArea } from "./location-card";
import { LocationsMap } from "./locations-map";
import { ScrollArea } from "@/components/ui/scroll-area";
import { calculateProfileScore } from "@/lib/profile/score-calculator";
import { getScoreColors } from "@/components/shared/profile-score";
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
function getOpenStatus(
  regularHours: RegularHours | null | undefined,
  t: (key: string, values?: Record<string, string | number>) => string,
): { isOpen: boolean; text: string } | null {
  if (!regularHours?.periods?.length) return null;

  const now = new Date();
  const days = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ];
  const today = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayPeriods = regularHours.periods.filter((p) => p.openDay === today);
  if (todayPeriods.length === 0)
    return { isOpen: false, text: t("closed_today") };

  for (const period of todayPeriods) {
    const openHours = period.openTime?.hours ?? 0;
    const openMinutes = period.openTime?.minutes ?? 0;
    const closeHours = period.closeTime?.hours ?? 24;
    const closeMinutes = period.closeTime?.minutes ?? 0;

    const openTime = openHours * 60 + openMinutes;
    const closeTime = closeHours * 60 + closeMinutes;

    if (openHours === 0 && closeHours === 24) {
      return { isOpen: true, text: t("open_24h") };
    }

    if (currentMinutes >= openTime && currentMinutes < closeTime) {
      const closeFormatted = `${closeHours > 12 ? closeHours - 12 : closeHours}:${closeMinutes.toString().padStart(2, "0")} ${closeHours >= 12 ? "PM" : "AM"}`;
      return { isOpen: true, text: t("closes_at", { time: closeFormatted }) };
    }
  }

  return { isOpen: false, text: t("closed") };
}

interface Address {
  addressLines?: string[] | null;
  locality?: string | null;
}

function formatAddress(
  address: Address | null | undefined,
  serviceArea: ServiceArea | undefined,
  t: (key: string, values?: Record<string, string | number>) => string,
): string {
  // Service Area Business (no physical address)
  if (serviceArea && !address) {
    if (serviceArea.businessType === "CUSTOMER_LOCATION_ONLY") {
      const places = serviceArea.places?.placeInfos;
      if (places?.length) {
        return t("serves_areas", {
          areas: places.map((p) => p.placeName).join(", "),
        });
      }
      return t("service_area_business");
    }
  }

  if (!address) return t("no_address");
  const parts: string[] = [];
  if (address.addressLines?.[0]) parts.push(address.addressLines[0]);
  if (address.locality) parts.push(address.locality);
  return parts.length > 0 ? parts.join(", ") : t("no_address");
}

// Expanded Location Card for Split View - Pro Card Design
function LocationDetailCard({
  location,
  t,
}: {
  location: LocationData;
  t: (key: string, values?: Record<string, string | number>) => string;
}) {
  const rating = location.averageRating
    ? parseFloat(location.averageRating)
    : 0;
  const profileScore = calculateProfileScore({
    locationName: location.locationName,
    primaryCategory: location.primaryCategory ?? null,
    additionalCategories: null,
    phone: location.phone ?? null,
    websiteUrl: location.websiteUrl ?? null,
    description: location.description ?? null,
    address: location.address ?? null,
    latitude: null,
    longitude: null,
    serviceArea: null,
    socialProfiles: null,
    metadata: location.metadata ?? null,
  });
  const scoreColors = getScoreColors(profileScore.percentage);
  const openStatus = getOpenStatus(location.regularHours, t);
  const pendingReviews = location.pendingReviewsCount ?? 0;

  // Status indicator based on pending reviews and rating
  const getStatusIndicator = () => {
    if (pendingReviews > 5)
      return {
        color: "bg-red-500",
        glow: "shadow-red-500/50",
        label: t("pending_count", { count: pendingReviews }),
      };
    if (pendingReviews > 0)
      return {
        color: "bg-amber-500",
        glow: "shadow-amber-500/50",
        label: t("pending_count", { count: pendingReviews }),
      };
    if (rating >= 4.5)
      return {
        color: "bg-emerald-500",
        glow: "shadow-emerald-500/50",
        label: t("status_all_good"),
      };
    if (rating >= 4.0)
      return {
        color: "bg-green-500",
        glow: "shadow-green-500/50",
        label: t("status_good"),
      };
    return {
      color: "bg-amber-500",
      glow: "shadow-amber-500/50",
      label: t("status_needs_attention"),
    };
  };

  const status = getStatusIndicator();

  const getRatingColor = (r: number) => {
    if (r >= 4.5) return "text-emerald-400";
    if (r >= 4.0) return "text-green-400";
    if (r >= 3.5) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <Link
      href={`/dashboard/locations/${location.id}`}
      className="block h-full group"
    >
      <div className="h-full rounded-xl border border-white/10 bg-zinc-900/80 overflow-hidden hover:border-primary/50 transition-all duration-300 flex flex-col">
        {/* Cover Image with Dark Overlay */}
        <div className="relative h-36 bg-gradient-to-br from-zinc-800 to-zinc-900 flex-shrink-0 overflow-hidden">
          {location.metadata?.coverUrl ? (
            <Image
              src={location.metadata.coverUrl}
              alt={location.locationName}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5" />
          )}
          {/* Darker gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/60 to-zinc-900/30" />

          {/* Status Glowing Dot - Top Right */}
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <span
              className={cn(
                "h-2.5 w-2.5 rounded-full shadow-lg animate-pulse",
                status.color,
                status.glow,
              )}
            />
            <span className="text-[10px] font-medium text-white/90 bg-black/40 backdrop-blur-sm px-2 py-0.5 rounded-full">
              {status.label}
            </span>
          </div>

          {/* Hover Quick Actions - Appear on Hover */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 px-3 bg-white/10 backdrop-blur-sm text-white hover:bg-primary hover:text-white border border-white/20"
              onClick={(e) => {
                e.preventDefault();
                window.location.href = `/dashboard/locations/${location.id}/reviews`;
              }}
            >
              <MessageSquare className="h-4 w-4 mr-1.5" />
              {t("reviews")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-9 px-3 bg-white/10 backdrop-blur-sm text-white hover:bg-primary hover:text-white border border-white/20"
              onClick={(e) => {
                e.preventDefault();
                // Trigger sync for this location
                window.location.href = `/dashboard/locations/${location.id}`;
              }}
            >
              <TrendingUp className="h-4 w-4 mr-1.5" />
              {t("analytics")}
            </Button>
          </div>

          {/* Logo - Bottom Left */}
          <div className="absolute -bottom-6 left-4 z-10">
            <div className="w-14 h-14 rounded-xl border-2 border-zinc-800 bg-zinc-900 overflow-hidden shadow-xl">
              {location.metadata?.logoUrl ? (
                <Image
                  src={location.metadata.logoUrl}
                  alt={location.locationName}
                  width={56}
                  height={56}
                  className="object-cover w-full h-full"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/30 to-primary/10 text-xl font-bold text-primary">
                  {location.locationName.charAt(0)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-4 pt-8 flex flex-col">
          {/* Title & Category */}
          <div className="mb-2">
            <h3 className="font-semibold text-white text-sm leading-tight line-clamp-1 mb-0.5">
              {location.locationName}
            </h3>
            {location.primaryCategory && (
              <span className="text-[11px] text-zinc-500">
                {location.primaryCategory}
              </span>
            )}
          </div>

          {/* Rating & Reviews - Compact */}
          <div className="flex items-center gap-3 mb-2">
            <div className="flex items-center gap-1">
              <Star
                className={cn(
                  "h-3.5 w-3.5 fill-current",
                  getRatingColor(rating),
                )}
              />
              <span
                className={cn("text-sm font-semibold", getRatingColor(rating))}
              >
                {rating > 0 ? rating.toFixed(1) : "—"}
              </span>
            </div>
            <span className="text-zinc-600">·</span>
            <span className="text-xs text-zinc-400">
              {t("reviews_count", { count: location.totalReviewCount ?? 0 })}
            </span>
          </div>

          {/* Address - Single Line */}
          <div className="flex items-center gap-1.5 mb-2 text-zinc-400">
            <MapPin className="h-3 w-3 flex-shrink-0" />
            <span className="text-xs truncate">
              {formatAddress(
                location.address,
                (location as LocationData & { serviceArea?: ServiceArea })
                  .serviceArea,
                t,
              )}
            </span>
          </div>

          {/* Open Status - Compact */}
          {openStatus && (
            <div className="flex items-center gap-1.5 mb-3">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  openStatus.isOpen ? "bg-emerald-500" : "bg-red-500",
                )}
              />
              <span
                className={cn(
                  "text-xs",
                  openStatus.isOpen ? "text-emerald-400" : "text-zinc-500",
                )}
              >
                {openStatus.text}
              </span>
            </div>
          )}

          {/* Profile Score Bar - Minimal */}
          <div className="mt-auto">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-zinc-500">
                {t("profile_score")}
              </span>
              <span
                className={cn("text-[10px] font-semibold", scoreColors.text)}
              >
                {profileScore.percentage}%
              </span>
            </div>
            <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${profileScore.percentage}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className={cn("h-full rounded-full", scoreColors.bg)}
              />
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
  onSearchChange,
}: LocationsSplitViewProps) {
  const t = useTranslations("locations");
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(
    null,
  );
  const [hoveredLocationId, setHoveredLocationId] = useState<string | null>(
    null,
  );
  const [viewMode, setViewMode] = useState<"list" | "map">("list");

  const filteredLocations = useMemo(() => {
    if (!searchQuery.trim()) return locations;
    const query = searchQuery.toLowerCase();
    return locations.filter(
      (location) =>
        location.locationName.toLowerCase().includes(query) ||
        location.storeCode?.toLowerCase().includes(query) ||
        location.primaryCategory?.toLowerCase().includes(query),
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
            placeholder={t("search_locations")}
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
                : "text-zinc-400 hover:text-white hover:bg-white/5",
            )}
          >
            <List className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t("view_list")}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode("map")}
            className={cn(
              "h-8 px-3 gap-1.5",
              viewMode === "map"
                ? "bg-primary/20 text-primary"
                : "text-zinc-400 hover:text-white hover:bg-white/5",
            )}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t("view_map")}</span>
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
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {t("no_results")}
                    </h3>
                    <p className="text-sm text-zinc-400 mb-4">
                      {t("no_results_match", { query: searchQuery })}
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => onSearchChange("")}
                      className="border-white/10 text-zinc-300 hover:bg-white/5"
                    >
                      {t("clear_search")}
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
                        selectedLocationId === location.id &&
                          "ring-2 ring-primary ring-offset-2 ring-offset-zinc-950",
                      )}
                    >
                      <LocationDetailCard location={location} t={t} />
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
          {t("showing_locations", {
            count: filteredLocations.length,
            total: locations.length,
          })}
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
