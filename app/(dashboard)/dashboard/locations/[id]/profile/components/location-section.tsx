"use client";

import { useState, useEffect } from "react";
import {
  MapPin,
  ExternalLink,
  AlertCircle,
  Search,
  Plus,
  X,
  Loader2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { SectionWrapper, InfoRow } from "./section-wrapper";
import type {
  ProfileData,
  ServiceAreaBusiness,
  ServiceAreaPlace,
} from "../hooks/use-profile-data";
import { sanitizeUrl } from "@/lib/utils";
import { useDebouncedCallback } from "use-debounce";
import { searchPlacesAction } from "@/app/actions/search";
import { useTranslations } from "next-intl";

// ============================================================================
// Types
// ============================================================================

interface PlaceSuggestion {
  placeId: string;
  placeName: string;
  description: string;
}

// ============================================================================
// Suggested Areas (UAE focused)
// ============================================================================

const suggestedAreas: PlaceSuggestion[] = [
  {
    placeId: "ChIJRcbZaklDXz4RYlEphFBu5r0",
    placeName: "Dubai",
    description: "Dubai, UAE",
  },
  {
    placeId: "ChIJoQ8Q6NxDXz4R1qbCLQNa-U0",
    placeName: "Abu Dhabi",
    description: "Abu Dhabi, UAE",
  },
  {
    placeId: "ChIJP3CjrC5XXz4Rc-fBdLKFcJM",
    placeName: "Sharjah",
    description: "Sharjah, UAE",
  },
  {
    placeId: "ChIJ7aYz8iemXj4RfCcGBYBLChs",
    placeName: "Ajman",
    description: "Ajman, UAE",
  },
  {
    placeId: "ChIJv6wp6VjuXj4REHiDmCqmOvQ",
    placeName: "Ras Al Khaimah",
    description: "Ras Al Khaimah, UAE",
  },
  {
    placeId: "ChIJjX7u91puXj4R4I2uMKQPAIQ",
    placeName: "Fujairah",
    description: "Fujairah, UAE",
  },
];

// ============================================================================
// Helpers
// ============================================================================

function formatAddress(address: ProfileData["address"]): string {
  if (!address) return "";

  const parts: string[] = [];

  if (address.addressLines?.length) {
    parts.push(...address.addressLines);
  }

  if (address.locality) {
    parts.push(address.locality);
  }

  if (address.administrativeArea) {
    parts.push(address.administrativeArea);
  }

  return parts.join(", ");
}

function getServiceAreaDescription(
  serviceArea: ProfileData["serviceArea"],
): string {
  if (!serviceArea) return "";

  if (serviceArea.businessType === "CUSTOMER_LOCATION_ONLY") {
    return "Service area business (visits customers)";
  }

  if (serviceArea.businessType === "CUSTOMER_AND_BUSINESS_LOCATION") {
    return "Serves at business & customer locations";
  }

  const places = serviceArea.places?.places;
  if (places?.length) {
    return places
      .map((p) => p.placeName)
      .filter(Boolean)
      .join(", ");
  }

  return "";
}

function getRegionFlag(regionCode: string | undefined | null): string {
  if (!regionCode) return "🌍";
  const flags: Record<string, string> = {
    AE: "🇦🇪",
    SA: "🇸🇦",
    EG: "🇪🇬",
    JO: "🇯🇴",
    KW: "🇰🇼",
    QA: "🇶🇦",
    BH: "🇧🇭",
    OM: "🇴🇲",
    LB: "🇱🇧",
    US: "🇺🇸",
    GB: "🇬🇧",
  };
  return flags[regionCode] || "🌍";
}

// ============================================================================
// Component
// ============================================================================

interface LocationSectionProps {
  data: ProfileData;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
}

export function LocationSection({
  data,
  onUpdate,
  isUpdating,
}: LocationSectionProps) {
  const t = useTranslations("profile");
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSuggestion[]>([]);
  const [selectedPlaces, setSelectedPlaces] = useState<ServiceAreaPlace[]>([]);

  const regionCode = data.address?.regionCode || "AE";

  // Initialize from data
  useEffect(() => {
    const existingPlaces = data.serviceArea?.places?.places || [];
    setSelectedPlaces(existingPlaces);
  }, [data.serviceArea]);

  // Reset when editing mode changes
  useEffect(() => {
    if (isEditing) {
      setSearchQuery("");
      setSearchResults([]);
      const existingPlaces = data.serviceArea?.places?.places || [];
      setSelectedPlaces(existingPlaces);
    }
  }, [isEditing, data.serviceArea]);

  const formattedAddress = formatAddress(data.address);
  const serviceAreaDesc = getServiceAreaDescription(data.serviceArea);
  const safeMapsUri = sanitizeUrl(data.metadata?.mapsUri);

  // Calculate completion
  const hasAddress = !!formattedAddress;
  const hasCoordinates = !!(data.latitude && data.longitude);
  const fields = [hasAddress, hasCoordinates];
  const completedFields = fields.filter(Boolean).length;
  const isComplete = hasAddress;
  const percentage = Math.round((completedFields / fields.length) * 100);

  // Search for places using server action
  const searchPlaces = useDebouncedCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      const result = await searchPlacesAction({
        query,
        region: regionCode,
      });

      if (result.success && result.data) {
        setSearchResults(result.data.predictions || []);
      } else {
        // Fallback to filtering suggested areas
        const filtered = suggestedAreas.filter(
          (area) =>
            area.placeName.toLowerCase().includes(query.toLowerCase()) ||
            area.description.toLowerCase().includes(query.toLowerCase()),
        );
        setSearchResults(filtered);
      }
    } catch {
      // Fallback to filtering suggested areas
      const filtered = suggestedAreas.filter(
        (area) =>
          area.placeName.toLowerCase().includes(query.toLowerCase()) ||
          area.description.toLowerCase().includes(query.toLowerCase()),
      );
      setSearchResults(filtered);
    } finally {
      setIsSearching(false);
    }
  }, 300);

  // Handle search input change
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    searchPlaces(value);
  };

  // Add place
  const handleAddPlace = (place: PlaceSuggestion) => {
    if (!selectedPlaces.some((p) => p.placeId === place.placeId)) {
      setSelectedPlaces([
        ...selectedPlaces,
        { placeName: place.placeName, placeId: place.placeId },
      ]);
    }
    setSearchQuery("");
    setSearchResults([]);
  };

  // Remove place
  const handleRemovePlace = (placeId: string) => {
    setSelectedPlaces(selectedPlaces.filter((p) => p.placeId !== placeId));
  };

  // Handle save
  const handleSave = async () => {
    const serviceArea: ServiceAreaBusiness | null =
      selectedPlaces.length > 0
        ? {
            businessType: "CUSTOMER_LOCATION_ONLY",
            places: { places: selectedPlaces },
            regionCode,
          }
        : null;

    const success = await onUpdate({ serviceArea });
    if (success) {
      setIsEditing(false);
    }
  };

  // Handle cancel
  const handleCancel = () => {
    const existingPlaces = data.serviceArea?.places?.places || [];
    setSelectedPlaces(existingPlaces);
    setSearchQuery("");
    setSearchResults([]);
    setIsEditing(false);
  };

  // Filter out already selected from suggestions
  const availableSuggestions = suggestedAreas.filter(
    (area) => !selectedPlaces.some((p) => p.placeId === area.placeId),
  );

  return (
    <SectionWrapper
      title={t("location_service_area")}
      subtitle={formattedAddress || t("not_configured")}
      icon={MapPin}
      isComplete={isComplete}
      percentage={percentage}
      isEditing={isEditing}
      onEdit={() => setIsEditing(true)}
      onCancel={handleCancel}
      onSave={handleSave}
      isSaving={isUpdating}
      editContent={
        <div className="space-y-4">
          {/* Address Info (Read-Only) */}
          {hasAddress && (
            <div className="p-3 bg-muted/30 rounded-lg border border-white/5">
              <p className="text-[10px] text-muted-foreground mb-1">
                {t("address_synced_from_google")}
              </p>
              <p className="text-sm text-foreground">{formattedAddress}</p>
              {data.latitude && data.longitude && (
                <p className="text-[10px] text-muted-foreground mt-1">
                  {parseFloat(data.latitude).toFixed(6)},{" "}
                  {parseFloat(data.longitude).toFixed(6)}
                </p>
              )}
            </div>
          )}

          {/* Service Area Editor */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-foreground">
              {t("service_areas")}
            </p>

            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={t("search_area")}
                className="bg-zinc-900 border-white/10 pl-10"
              />
              {isSearching && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 animate-spin" />
              )}
            </div>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="space-y-1">
                {searchResults.map((result) => (
                  <button
                    key={result.placeId}
                    onClick={() => handleAddPlace(result)}
                    className="w-full flex items-center gap-2 p-2 rounded-lg bg-zinc-800/50 border border-zinc-700 hover:border-primary/50 hover:bg-zinc-800 transition-colors text-left"
                  >
                    <Plus className="h-3.5 w-3.5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs text-white truncate">
                        {result.placeName}
                      </p>
                      <p className="text-[10px] text-zinc-500 truncate">
                        {result.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Suggested Areas */}
            {!searchQuery && availableSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {availableSuggestions.slice(0, 4).map((area) => (
                  <button
                    key={area.placeId}
                    onClick={() => handleAddPlace(area)}
                    className="flex items-center gap-1 px-2 py-1 rounded-full border border-zinc-600 hover:border-primary/50 hover:bg-primary/10 transition-colors text-[10px] text-white"
                  >
                    <Plus className="h-3 w-3 text-primary" />
                    {area.placeName}
                  </button>
                ))}
              </div>
            )}

            {/* Selected Areas */}
            {selectedPlaces.length > 0 ? (
              <div className="space-y-1.5">
                {selectedPlaces.map((place) => (
                  <div
                    key={place.placeId}
                    className="flex items-center justify-between p-2 rounded-lg bg-primary/10 border border-primary/30"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      <span className="text-xs text-white">
                        {place.placeName}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemovePlace(place.placeId!)}
                      className="p-1 rounded text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 border border-dashed border-zinc-700 rounded-lg">
                <MapPin className="h-5 w-5 text-zinc-600 mx-auto mb-1" />
                <p className="text-[10px] text-zinc-500">
                  {t("no_service_areas_selected")}
                </p>
              </div>
            )}
          </div>
        </div>
      }
    >
      {/* View Mode Content */}
      {hasAddress ? (
        <div className="space-y-3">
          {/* Mini Map Link */}
          {safeMapsUri && (
            <a
              href={safeMapsUri}
              target="_blank"
              rel="noopener noreferrer"
              className="block relative h-24 rounded-xl overflow-hidden border border-white/10 bg-muted group"
            >
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center mx-auto mb-1 shadow-lg shadow-primary/30">
                    <MapPin className="w-4 h-4 text-white" />
                  </div>
                  <p className="text-foreground text-xs font-medium">
                    {data.address?.locality || "View Location"}
                  </p>
                </div>
              </div>
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="flex items-center gap-2 text-white text-xs font-medium">
                  <ExternalLink className="h-3 w-3" />
                  {t("open_in_google_maps")}
                </span>
              </div>
            </a>
          )}

          {/* Info Rows */}
          <InfoRow
            label={t("address")}
            value={formattedAddress}
            isComplete={!!formattedAddress}
          />

          {data.address?.regionCode && (
            <InfoRow
              label={t("region")}
              value={
                <span className="flex items-center gap-2">
                  <span className="text-base">
                    {getRegionFlag(data.address.regionCode)}
                  </span>
                  {data.address.regionCode}
                </span>
              }
              isComplete
            />
          )}

          {data.latitude && data.longitude && (
            <InfoRow
              label={t("coordinates")}
              value={`${parseFloat(data.latitude).toFixed(6)}, ${parseFloat(data.longitude).toFixed(6)}`}
              isComplete
            />
          )}

          <InfoRow
            label={t("service_area")}
            value={serviceAreaDesc || t("not_configured")}
            isComplete={!!data.serviceArea}
          />
        </div>
      ) : (
        /* Empty State */
        <div className="flex items-center gap-4 py-4">
          <AlertCircle className="h-5 w-5 text-warning shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-foreground font-medium">
              {t("no_address_configured")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("address_synced_from_google")}
            </p>
          </div>
        </div>
      )}
    </SectionWrapper>
  );
}
