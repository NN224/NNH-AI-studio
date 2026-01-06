"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { updateLocation, getLocationAction } from "@/app/actions/locations";
import { useServerAction } from "@/hooks/use-server-action";
import { calculateProfileScore, type ProfileScoreResult } from "@/lib/profile/score-calculator";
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
  places?: { places?: ServiceAreaPlace[] };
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
  additionalCategories: Array<{ displayName: string; categoryId: string }> | null;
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

export function useProfileData(locationId: string): UseProfileDataReturn {
  const [data, setData] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateLocation,
    { successMessage: "Changes saved!", showErrorToast: true }
  );

  // Fetch data using Server Action
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const result = await getLocationAction({ locationId });

      if (!result.success || !result.data?.location) {
        throw new Error(result.error || "Location not found");
      }

      // Map the location data to ProfileData format
      const loc = result.data.location;
      setData({
        id: loc.id,
        locationName: loc.locationName,
        primaryCategory: loc.primaryCategory,
        primaryCategoryId: loc.primaryCategoryId,
        additionalCategories: loc.additionalCategories as ProfileData["additionalCategories"],
        address: loc.address as ProfileData["address"],
        latitude: loc.latitude,
        longitude: loc.longitude,
        serviceArea: loc.serviceArea as ProfileData["serviceArea"],
        phone: loc.phone,
        websiteUrl: loc.websiteUrl,
        description: loc.description,
        socialProfiles: loc.socialProfiles as SocialProfiles | null,
        regularHours: loc.regularHours as ProfileData["regularHours"],
        specialHours: loc.specialHours as ProfileData["specialHours"],
        metadata: loc.metadata as ProfileData["metadata"],
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load data";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [locationId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate profile score
  const profileScore = data ? calculateProfileScore(data) : null;

  // Update section - transforms ProfileData to match action schema
  const updateSection = useCallback(
    async (updates: Partial<ProfileData>): Promise<boolean> => {
      // Transform updates to match the updateLocation schema
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const transformedData: Record<string, any> = {};

      // Direct mappings (same structure)
      if (updates.phone !== undefined) transformedData.phone = updates.phone;
      if (updates.websiteUrl !== undefined) transformedData.websiteUrl = updates.websiteUrl;
      if (updates.description !== undefined) transformedData.description = updates.description;
      if (updates.regularHours !== undefined) transformedData.regularHours = updates.regularHours;
      if (updates.specialHours !== undefined) transformedData.specialHours = updates.specialHours;
      if (updates.socialProfiles !== undefined) transformedData.socialProfiles = updates.socialProfiles;
      if (updates.additionalCategories !== undefined) transformedData.additionalCategories = updates.additionalCategories;

      // Transform primaryCategory: from separate fields to object
      if (updates.primaryCategory !== undefined || updates.primaryCategoryId !== undefined) {
        const displayName = updates.primaryCategory ?? data?.primaryCategory;
        const categoryId = updates.primaryCategoryId ?? data?.primaryCategoryId;
        transformedData.primaryCategory = displayName && categoryId
          ? { displayName, categoryId }
          : null;
      }

      // Transform address to storefrontAddress
      if (updates.address !== undefined) {
        transformedData.storefrontAddress = updates.address;
      }

      // Note: serviceArea is not supported by updateLocation action
      // It should be handled by a different API if needed

      const result = await executeUpdate({ locationId, data: transformedData });
      if (result?.success) {
        setData((prev) => (prev ? { ...prev, ...updates } : null));
        return true;
      }
      return false;
    },
    [executeUpdate, locationId, data]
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
