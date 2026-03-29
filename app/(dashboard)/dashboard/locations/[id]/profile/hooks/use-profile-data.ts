"use client";

import { useState, useEffect, useCallback, useRef, useTransition } from "react";
import { toast } from "sonner";
import { updateLocation, getLocationAction } from "@/app/actions/locations";
import {
  calculateProfileScore,
  type ProfileScoreResult,
} from "@/lib/profile/score-calculator";
import { normalizeServiceArea } from "@/lib/profile/service-area";
import type { SocialProfiles } from "@/components/locations/social-profiles-editor";

// ============================================================================
// Types
// ============================================================================

export interface ServiceAreaPlace {
  placeId?: string;
  placeName?: string;
}

export interface ServiceAreaBusiness {
  businessType?: "CUSTOMER_LOCATION_ONLY" | "CUSTOMER_AND_BUSINESS_LOCATION";
  places?: {
    places?: ServiceAreaPlace[];
    placeInfos?: ServiceAreaPlace[];
  };
  regionCode?: string;
}

export interface TimePeriod {
  hours?: number;
  minutes?: number;
}

export interface HoursPeriod {
  openDay?: string | null;
  closeDay?: string | null;
  openTime?: TimePeriod | null;
  closeTime?: TimePeriod | null;
}

export interface SpecialHour {
  startDate: { year: number; month: number; day: number };
  endDate?: { year: number; month: number; day: number };
  isClosed?: boolean;
  openTime?: TimePeriod;
  closeTime?: TimePeriod;
}

export interface RegularHours {
  periods?: HoursPeriod[] | null;
}

export interface ProfileData {
  id: string;
  locationName: string;
  primaryCategory: string | null;
  primaryCategoryId: string | null;
  additionalCategories: Array<{
    displayName: string;
    categoryId: string;
  }> | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    regionCode?: string | null;
    languageCode?: string | null;
  } | null;
  latitude?: string | null;
  longitude?: string | null;
  serviceArea: ServiceAreaBusiness | null;
  phone: string | null;
  websiteUrl: string | null;
  description: string | null;
  socialProfiles: SocialProfiles | null;
  regularHours: RegularHours | null;
  specialHours: SpecialHour[] | null;
  metadata: {
    logoUrl?: string | null;
    coverUrl?: string | null;
    mapsUri?: string | null;
    placeId?: string | null;
  } | null;
}

export interface UseProfileDataReturn {
  data: ProfileData | null;
  isLoading: boolean;
  error: string | null;
  profileScore: ProfileScoreResult | null;
  updateSection: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
  refetch: () => Promise<void>;
}

// ============================================================================
// Hook
// ============================================================================

export function useProfileData(
  locationId: string,
  initialData?: ProfileData | null,
): UseProfileDataReturn {
  const [data, setData] = useState<ProfileData | null>(initialData ?? null);
  const [isLoading, setIsLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, startTransition] = useTransition();

  // Store previous data for rollback on error (optimistic updates)
  const previousDataRef = useRef<ProfileData | null>(null);

  // Fetch data using Server Action
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const result = await getLocationAction({ locationId });

      const locationData = result.data?.location;
      const hasLocation = locationData !== null && locationData !== undefined;

      if (!result.success || !hasLocation) {
        const errorMessage = result.error ?? "Location not found";
        throw new Error(errorMessage);
      }

      // Map the location data to ProfileData format
      const loc = locationData;
      setData({
        id: loc.id,
        locationName: loc.locationName,
        primaryCategory: loc.primaryCategory,
        primaryCategoryId: loc.primaryCategoryId,
        additionalCategories:
          loc.additionalCategories as ProfileData["additionalCategories"],
        address: loc.address as ProfileData["address"],
        latitude: loc.latitude,
        longitude: loc.longitude,
        serviceArea: normalizeServiceArea(loc.serviceArea),
        phone: loc.phone,
        websiteUrl: loc.websiteUrl,
        description: loc.description,
        socialProfiles: loc.socialProfiles as ProfileData["socialProfiles"],
        regularHours: loc.regularHours as ProfileData["regularHours"],
        specialHours: loc.specialHours as ProfileData["specialHours"],
        metadata: loc.metadata as ProfileData["metadata"],
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load data";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [locationId]);

  // Skip initial fetch if server-provided data exists
  const hasInitialData = useRef(Boolean(initialData));
  useEffect((): void => {
    if (hasInitialData.current) {
      hasInitialData.current = false;
      return;
    }
    void fetchData();
  }, [fetchData]);

  // Calculate profile score
  const profileScore = data ? calculateProfileScore(data) : null;

  // Update section - with optimistic updates
  // Changes are applied immediately to the UI, then confirmed or reverted based on server response
  const updateSection = useCallback(
    async (updates: Partial<ProfileData>): Promise<boolean> => {
      // Transform updates to match the updateLocation schema
      const transformedData: Record<string, unknown> = {};

      // Direct mappings (same structure)
      if (updates.phone !== undefined) transformedData.phone = updates.phone;
      if (updates.websiteUrl !== undefined)
        transformedData.websiteUrl = updates.websiteUrl;
      if (updates.description !== undefined)
        transformedData.description = updates.description;
      if (updates.regularHours !== undefined)
        transformedData.regularHours = updates.regularHours;
      if (updates.specialHours !== undefined)
        transformedData.specialHours = updates.specialHours;
      if (updates.socialProfiles !== undefined)
        transformedData.socialProfiles = updates.socialProfiles;
      if (updates.serviceArea !== undefined)
        transformedData.serviceArea = updates.serviceArea;
      if (updates.additionalCategories !== undefined)
        transformedData.additionalCategories = updates.additionalCategories;

      // Transform primaryCategory: from separate fields to object
      if (
        updates.primaryCategory !== undefined ||
        updates.primaryCategoryId !== undefined
      ) {
        const displayName =
          updates.primaryCategory ?? data?.primaryCategory ?? null;
        const categoryId =
          updates.primaryCategoryId ?? data?.primaryCategoryId ?? null;
        const hasDisplayName =
          displayName !== null &&
          displayName !== undefined &&
          displayName !== "";
        const hasCategoryId =
          categoryId !== null && categoryId !== undefined && categoryId !== "";
        transformedData.primaryCategory =
          hasDisplayName && hasCategoryId ? { displayName, categoryId } : null;
      }

      // Transform address to storefrontAddress
      if (updates.address !== undefined) {
        transformedData.storefrontAddress = updates.address;
      }

      // Store current data for potential rollback
      previousDataRef.current = data;

      // Apply optimistic update immediately
      setData((prev) => (prev ? { ...prev, ...updates } : null));

      // Wrap server call in transition for loading state
      return new Promise<boolean>((resolve) => {
        startTransition(async () => {
          try {
            const result = await updateLocation({
              locationId,
              data: transformedData,
            });

            const isSuccess = result?.success === true;
            if (isSuccess) {
              // Success - keep the optimistic update
              toast.success("Changes saved!");
              previousDataRef.current = null;
              resolve(true);
            } else {
              // Error - rollback optimistic update
              setData(previousDataRef.current);
              previousDataRef.current = null;
              const errorMessage = result?.error ?? "Failed to save changes";
              toast.error(errorMessage);
              resolve(false);
            }
          } catch (err) {
            // Exception - rollback optimistic update
            setData(previousDataRef.current);
            previousDataRef.current = null;
            const message =
              err instanceof Error
                ? err.message
                : "An unexpected error occurred";
            toast.error(message);
            resolve(false);
          }
        });
      });
    },
    [locationId, data],
  );

  return {
    data,
    isLoading,
    error,
    profileScore,
    updateSection,
    isUpdating,
    refetch: fetchData,
  };
}
