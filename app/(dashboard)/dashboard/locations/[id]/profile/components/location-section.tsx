"use client";

import { useState, useEffect, useMemo } from "react";
import { MapPin, AlertCircle, Search, Plus, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SectionWrapper, InfoRow } from "./section-wrapper";
import { getServiceAreaPlaces } from "@/lib/profile/service-area";
import type {
  ProfileData,
  ServiceAreaBusiness,
  ServiceAreaPlace,
} from "../hooks/use-profile-data";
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
  if (address === null || address === undefined) return "";

  const parts: string[] = [];
  const addressLines = address.addressLines ?? [];
  const locality = address.locality ?? "";
  const administrativeArea = address.administrativeArea ?? "";

  if (addressLines.length > 0) {
    parts.push(...addressLines);
  }

  if (locality !== "") {
    parts.push(locality);
  }

  if (administrativeArea !== "") {
    parts.push(administrativeArea);
  }

  return parts.join(", ");
}

function getRegionFlag(regionCode: string | undefined | null): string {
  if (regionCode === null || regionCode === undefined || regionCode === "") {
    return "🌍";
  }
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
  return flags[regionCode] ?? "🌍";
}

// ============================================================================
// Component
// ============================================================================

interface LocationSectionProps {
  data: ProfileData;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
  disabled?: boolean;
}

export function LocationSection({
  data,
  onUpdate,
  isUpdating,
  disabled,
}: LocationSectionProps): React.JSX.Element {
  const t = useTranslations("profile");
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSuggestion[]>([]);
  const [selectedPlaces, setSelectedPlaces] = useState<ServiceAreaPlace[]>([]);

  const regionCode = data.address?.regionCode ?? "AE";
  const formattedAddress = formatAddress(data.address);
  const hasAddress = formattedAddress !== "";
  const latitude = data.latitude ?? "";
  const longitude = data.longitude ?? "";
  const hasCoordinates = latitude !== "" && longitude !== "";
  const existingPlaces = useMemo(
    (): ServiceAreaPlace[] => getServiceAreaPlaces(data.serviceArea),
    [data.serviceArea],
  );
  const serviceAreaNames = existingPlaces
    .map((place) => place.placeName ?? "")
    .filter((name) => name !== "");
  const serviceAreaDesc =
    serviceAreaNames.length > 0
      ? serviceAreaNames.join(", ")
      : data.serviceArea?.businessType === "CUSTOMER_LOCATION_ONLY"
        ? t("service_area_business_visits")
        : data.serviceArea?.businessType === "CUSTOMER_AND_BUSINESS_LOCATION"
          ? t("serves_at_business_customer")
          : "";
  const hasServiceArea =
    data.serviceArea !== null && data.serviceArea !== undefined;
  const hasSearchQuery = searchQuery.trim() !== "";
  const addressRegionCode = data.address?.regionCode ?? "";
  const hasRegionCode = addressRegionCode !== "";
  const subtitleText = hasAddress ? formattedAddress : t("not_configured");

  // Initialize from data
  useEffect((): void => {
    setSelectedPlaces(existingPlaces);
  }, [existingPlaces]);

  // Reset when editing mode changes
  useEffect((): void => {
    if (isEditing) {
      setSearchQuery("");
      setSearchResults([]);
      setSelectedPlaces(existingPlaces);
    }
  }, [existingPlaces, isEditing]);

  // Calculate completion
  const completedFields = Number(hasAddress) + Number(hasCoordinates);
  const totalFields = 2;
  const isComplete = hasAddress;
  const percentage = Math.round((completedFields / totalFields) * 100);

  // Search for places using server action
  const searchPlaces = useDebouncedCallback(
    async (query: string): Promise<void> => {
      const trimmedQuery = query.trim();
      if (trimmedQuery === "") {
        setSearchResults([]);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      try {
        const result = await searchPlacesAction({
          query: trimmedQuery,
          region: regionCode,
        });

        if (
          result.success &&
          result.data !== null &&
          result.data !== undefined
        ) {
          const predictions = result.data.predictions ?? [];
          setSearchResults(predictions);
        } else {
          // Fallback to filtering suggested areas
          const filtered = suggestedAreas.filter(
            (area) =>
              area.placeName
                .toLowerCase()
                .includes(trimmedQuery.toLowerCase()) ||
              area.description
                .toLowerCase()
                .includes(trimmedQuery.toLowerCase()),
          );
          setSearchResults(filtered);
        }
      } catch {
        // Fallback to filtering suggested areas
        const filtered = suggestedAreas.filter(
          (area) =>
            area.placeName.toLowerCase().includes(trimmedQuery.toLowerCase()) ||
            area.description.toLowerCase().includes(trimmedQuery.toLowerCase()),
        );
        setSearchResults(filtered);
      } finally {
        setIsSearching(false);
      }
    },
    300,
  );

  // Handle search input change
  const handleSearchChange = (value: string): void => {
    setSearchQuery(value);
    void searchPlaces(value);
  };

  // Add place
  const handleAddPlace = (place: PlaceSuggestion): void => {
    const alreadySelected = selectedPlaces.some(
      (selected) => selected.placeId === place.placeId,
    );
    if (!alreadySelected) {
      setSelectedPlaces([
        ...selectedPlaces,
        { placeName: place.placeName, placeId: place.placeId },
      ]);
    }
    setSearchQuery("");
    setSearchResults([]);
  };

  // Remove place
  const handleRemovePlace = (placeId: string): void => {
    setSelectedPlaces(
      selectedPlaces.filter((place) => place.placeId !== placeId),
    );
  };

  // Handle save
  const handleSave = async (): Promise<void> => {
    const hasStorefrontAddress = Boolean(
      (data.address?.addressLines && data.address.addressLines.length > 0) ||
        (data.address?.locality && data.address.locality.trim() !== ""),
    );
    const businessType = hasStorefrontAddress
      ? "CUSTOMER_AND_BUSINESS_LOCATION"
      : "CUSTOMER_LOCATION_ONLY";

    const serviceArea: ServiceAreaBusiness | null =
      selectedPlaces.length > 0
        ? {
            businessType,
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
  const handleCancel = (): void => {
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
      subtitle={subtitleText}
      icon={MapPin}
      isComplete={isComplete}
      percentage={percentage}
      isEditing={isEditing}
      disabled={disabled}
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
                {t("address_managed_on_google")}
              </p>
              <p className="text-sm text-foreground">{formattedAddress}</p>
              {hasCoordinates && (
                <p className="text-[10px] text-muted-foreground mt-1">
                  {parseFloat(latitude).toFixed(6)},{" "}
                  {parseFloat(longitude).toFixed(6)}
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
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={t("search_area")}
                className="bg-zinc-900 border-white/10 ps-10"
              />
              {isSearching && (
                <Loader2 className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 animate-spin" />
              )}
            </div>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="space-y-1">
                {searchResults.map((result) => (
                  <button
                    key={result.placeId}
                    onClick={() => {
                      handleAddPlace(result);
                    }}
                    className="w-full flex items-center gap-2 p-2 rounded-lg bg-zinc-800/50 border border-border hover:border-primary/50 hover:bg-zinc-800 transition-colors text-start"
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
            {!hasSearchQuery && availableSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {availableSuggestions.slice(0, 4).map((area) => (
                  <button
                    key={area.placeId}
                    onClick={() => {
                      handleAddPlace(area);
                    }}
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
                {selectedPlaces.map((place) => {
                  const placeId = place.placeId ?? "";
                  const placeKey = placeId !== "" ? placeId : place.placeName;
                  const canRemove = placeId !== "";

                  return (
                    <div
                      key={placeKey}
                      className="flex items-center justify-between p-2 rounded-lg bg-primary/10 border border-primary/30"
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        <span className="text-xs text-white">
                          {place.placeName}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          if (canRemove) {
                            handleRemovePlace(placeId);
                          }
                        }}
                        className="p-1 rounded text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-4 border border-dashed border-border rounded-lg">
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
          {/* Info Rows */}
          <InfoRow
            label={t("address_managed_on_google")}
            value={formattedAddress}
            isComplete={hasAddress}
          />

          {hasRegionCode && (
            <InfoRow
              label={t("region")}
              value={
                <span className="flex items-center gap-2">
                  <span className="text-base">
                    {getRegionFlag(addressRegionCode)}
                  </span>
                  {addressRegionCode}
                </span>
              }
              isComplete
            />
          )}

          {hasCoordinates && (
            <InfoRow
              label={t("coordinates")}
              value={`${parseFloat(latitude).toFixed(6)}, ${parseFloat(longitude).toFixed(6)}`}
              isComplete
            />
          )}

          <InfoRow
            label={t("service_area")}
            value={
              serviceAreaDesc !== "" ? serviceAreaDesc : t("not_configured")
            }
            isComplete={hasServiceArea}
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
