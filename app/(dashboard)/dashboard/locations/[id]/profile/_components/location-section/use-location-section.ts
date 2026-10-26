"use client";

import { useEffect, useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import { searchPlacesAction } from "@/app/actions/search";
import { suggestedAreas, type PlaceSuggestion } from "./suggested-areas";
import type {
  ProfileData,
  ServiceAreaBusiness,
  ServiceAreaPlace,
} from "../../hooks/use-profile-data";

export function useLocationSection(
  data: ProfileData,
  existingPlaces: ServiceAreaPlace[],
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>,
  startEditing = false,
) {
  const [isEditing, setIsEditing] = useState(startEditing);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSuggestion[]>([]);
  const [selectedPlaces, setSelectedPlaces] = useState<ServiceAreaPlace[]>([]);

  const regionCode = data.address?.regionCode ?? "AE";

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

  return {
    isEditing,
    setIsEditing,
    searchQuery,
    isSearching,
    searchResults,
    selectedPlaces,
    handleSearchChange,
    handleAddPlace,
    handleRemovePlace,
    handleSave,
    handleCancel,
  };
}
