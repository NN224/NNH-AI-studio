"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, Plus, X, Loader2, Search } from "lucide-react";
import { useDebouncedCallback } from "use-debounce";
import { searchPlacesAction } from "@/app/actions/search";

// ============================================================================
// Types
// ============================================================================

interface ServiceAreaPlace {
  placeName?: string;
  placeId?: string;
}

export interface ServiceAreaData {
  businessType?:
    | "CUSTOMER_LOCATION_ONLY"
    | "CUSTOMER_AND_BUSINESS_LOCATION"
    | null;
  places?: {
    placeInfos?: ServiceAreaPlace[];
  } | null;
  regionCode?: string | null;
}

interface PlaceSuggestion {
  placeId: string;
  placeName: string;
  description: string;
}

interface ServiceAreaEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceArea: ServiceAreaData | null;
  regionCode?: string;
  onSave: (serviceArea: ServiceAreaData | null) => Promise<void>;
  isSaving?: boolean;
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
  {
    placeId: "ChIJxZkvDR7qXj4RKI2hM-QwJqU",
    placeName: "Umm Al Quwain",
    description: "Umm Al Quwain, UAE",
  },
  {
    placeId: "ChIJO9bQ0hZDXz4RwXBi8ry7-4M",
    placeName: "Al Aweer",
    description: "Al Aweer, Dubai",
  },
];

// ============================================================================
// Component
// ============================================================================

export function ServiceAreaEditSheet({
  open,
  onOpenChange,
  serviceArea,
  regionCode = "AE",
  onSave,
  isSaving = false,
}: ServiceAreaEditSheetProps) {
  const t = useTranslations("businessInfo");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSuggestion[]>([]);
  const [selectedPlaces, setSelectedPlaces] = useState<ServiceAreaPlace[]>([]);

  // Initialize from props
  useEffect(() => {
    if (open) {
      const existingPlaces = serviceArea?.places?.placeInfos || [];
      setSelectedPlaces(existingPlaces);
      setSearchQuery("");
      setSearchResults([]);
    }
  }, [open, serviceArea]);

  // Search for places using Google Places API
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
    if (
      !selectedPlaces.some((p: ServiceAreaPlace) => p.placeId === place.placeId)
    ) {
      setSelectedPlaces([
        ...selectedPlaces,
        { placeName: place.placeName, placeId: place.placeId },
      ]);
    }
    setSearchQuery("");
    setSearchResults([]);
  };

  // Add from suggested
  const handleAddSuggested = (place: PlaceSuggestion) => {
    if (
      !selectedPlaces.some((p: ServiceAreaPlace) => p.placeId === place.placeId)
    ) {
      setSelectedPlaces([
        ...selectedPlaces,
        { placeName: place.placeName, placeId: place.placeId },
      ]);
    }
  };

  // Remove place
  const handleRemovePlace = (placeId: string) => {
    setSelectedPlaces(
      selectedPlaces.filter((p: ServiceAreaPlace) => p.placeId !== placeId),
    );
  };

  // Handle save
  const handleSave = async () => {
    if (selectedPlaces.length === 0) {
      await onSave(null);
    } else {
      const data: ServiceAreaData = {
        businessType: "CUSTOMER_LOCATION_ONLY",
        places: {
          placeInfos: selectedPlaces,
        },
        regionCode,
      };
      await onSave(data);
    }
    onOpenChange(false);
  };

  // Filter out already selected from suggestions
  const availableSuggestions = suggestedAreas.filter(
    (area: PlaceSuggestion) =>
      !selectedPlaces.some((p: ServiceAreaPlace) => p.placeId === area.placeId),
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="bg-zinc-900 border-zinc-800 w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-white">
            {t("service_area_title")}
          </SheetTitle>
          <SheetDescription className="text-zinc-400">
            {t("service_area_subtitle")}{" "}
            <a
              href="https://support.google.com/business/answer/9157481"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline"
            >
              {t("learn_more")}
            </a>
          </SheetDescription>
        </SheetHeader>

        <div className="py-6 space-y-6">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={t("search_area")}
              className="bg-zinc-800 border-zinc-700 text-white pl-10 h-12"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 animate-spin" />
            )}
          </div>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="space-y-2">
              {searchResults.map((result) => (
                <button
                  key={result.placeId}
                  onClick={() => handleAddPlace(result)}
                  className="w-full flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 border border-zinc-700 hover:border-primary/50 hover:bg-zinc-800 transition-colors text-left"
                >
                  <Plus className="h-4 w-4 text-blue-400 shrink-0" />
                  <div>
                    <p className="text-sm text-white">{result.placeName}</p>
                    <p className="text-xs text-zinc-500">
                      {result.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Suggested Areas */}
          {!searchQuery && availableSuggestions.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm text-zinc-500">
                {t("suggested_service_areas")}
              </p>
              <div className="flex flex-wrap gap-2">
                {availableSuggestions.slice(0, 4).map((area) => (
                  <button
                    key={area.placeId}
                    onClick={() => handleAddSuggested(area)}
                    className="flex items-center gap-2 px-3 py-2 rounded-full border border-zinc-600 hover:border-blue-400/50 hover:bg-blue-500/10 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5 text-blue-400" />
                    <span className="text-sm text-white">{area.placeName}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Selected Areas */}
          <div className="space-y-3">
            <p className="text-sm text-zinc-500">
              {t("selected_service_areas")}
            </p>
            {selectedPlaces.length > 0 ? (
              <div className="space-y-2">
                {selectedPlaces.map((place) => (
                  <div
                    key={place.placeId}
                    className="flex items-center justify-between p-3 rounded-lg bg-blue-500/10 border border-blue-500/30"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-blue-400" />
                      <span className="text-sm text-white">
                        {place.placeName}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemovePlace(place.placeId!)}
                      className="p-1 rounded-md text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 border border-dashed border-zinc-700 rounded-xl">
                <MapPin className="h-6 w-6 text-zinc-600 mx-auto mb-2" />
                <p className="text-sm text-zinc-500">{t("no_service_areas")}</p>
              </div>
            )}
          </div>
        </div>

        <SheetFooter className="flex-row gap-3">
          <Button
            onClick={handleSave}
            isLoading={isSaving}
            loadingText={t("saving")}
            className="bg-blue-500 hover:bg-blue-600 text-white"
          >
            {t("save")}
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-zinc-600 text-zinc-300 hover:bg-zinc-800"
          >
            {t("cancel")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
