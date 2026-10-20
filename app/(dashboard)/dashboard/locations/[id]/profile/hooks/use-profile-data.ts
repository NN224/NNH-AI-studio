"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { saveProfileChanges } from "@/app/actions/profile-save";
import {
  dayOfWeekEnum,
  type ProfileChanges,
  type ProfileSaveResult,
} from "@/lib/profile/profile-changes-schema";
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

export interface SpecialHour {
  startDate: { year: number; month: number; day: number };
  endDate?: { year: number; month: number; day: number };
  isClosed?: boolean;
  openTime?: TimePeriod;
  closeTime?: TimePeriod;
}

export interface RegularHours {
  periods?: Array<{
    openDay?: string | null;
    closeDay?: string | null;
    openTime?: TimePeriod | null;
    closeTime?: TimePeriod | null;
  }> | null;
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

// ============================================================================
// Mapping to the server contract
// ============================================================================

function toSocialChanges(
  profiles: SocialProfiles | null,
): ProfileChanges["socialProfiles"] {
  if (profiles === null) return null;
  return Object.fromEntries(
    Object.entries(profiles).map(([key, value]) => [key, value ?? null]),
  );
}

function toServiceAreaChanges(
  area: ServiceAreaBusiness | null,
): ProfileChanges["serviceArea"] {
  if (area === null) return null;
  const places = (area.places?.places ?? area.places?.placeInfos ?? []).flatMap(
    (place) =>
      place.placeId !== undefined && place.placeName !== undefined
        ? [{ placeId: place.placeId, placeName: place.placeName }]
        : [],
  );
  return {
    businessType: area.businessType,
    regionCode: area.regionCode,
    places: { places },
  };
}

function toRegularHoursChanges(
  hours: RegularHours | null,
): ProfileChanges["regularHours"] {
  if (hours === null) return null;
  const periods = (hours.periods ?? []).flatMap((period) => {
    const openDay = dayOfWeekEnum.safeParse(period.openDay);
    const closeDay = dayOfWeekEnum.safeParse(period.closeDay);
    if (!openDay.success || !closeDay.success) return [];
    return [
      {
        openDay: openDay.data,
        closeDay: closeDay.data,
        openTime: period.openTime ?? undefined,
        closeTime: period.closeTime ?? undefined,
      },
    ];
  });
  return { periods };
}

// ============================================================================
// Hook
// ============================================================================

export function useProfileData(
  locationId: string,
  initialData?: ProfileData | null,
): {
  data: ProfileData | null;
  updateSection: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
} {
  const t = useTranslations("profile");
  const router = useRouter();
  const [data, setData] = useState<ProfileData | null>(initialData ?? null);
  const [isUpdating, setIsUpdating] = useState(false);

  const updateSection = useCallback(
    async (updates: Partial<ProfileData>): Promise<boolean> => {
      const changes: ProfileChanges = {};

      if (updates.locationName !== undefined) {
        changes.title = updates.locationName;
      }
      if (updates.phone !== undefined) {
        changes.phone = updates.phone;
      }
      if (updates.websiteUrl !== undefined) {
        changes.websiteUrl = updates.websiteUrl;
      }
      if (updates.description !== undefined) {
        changes.description = updates.description;
      }
      if (updates.additionalCategories !== undefined) {
        changes.additionalCategories = updates.additionalCategories;
      }
      if (updates.socialProfiles !== undefined) {
        changes.socialProfiles = toSocialChanges(updates.socialProfiles);
      }
      if (updates.serviceArea !== undefined) {
        changes.serviceArea = toServiceAreaChanges(updates.serviceArea);
      }
      if (updates.regularHours !== undefined) {
        changes.regularHours = toRegularHoursChanges(updates.regularHours);
      }
      if (updates.specialHours !== undefined) {
        changes.specialHours = updates.specialHours;
      }

      // Map primaryCategory + primaryCategoryId -> primaryCategory object { displayName, categoryId } | null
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
        changes.primaryCategory =
          hasDisplayName && hasCategoryId ? { displayName, categoryId } : null;
      }

      setIsUpdating(true);
      try {
        const result = await saveProfileChanges({ locationId, changes });

        if (!result || !result.success || !result.data) {
          toast.error(result?.error ?? t("save.generic_error"));
          return false;
        }

        const saveResult: ProfileSaveResult = result.data;

        if (saveResult.status === "saved") {
          setData((prev) => (prev ? { ...prev, ...updates } : null));
          toast.success(t("save.saved_to_google"));
          router.refresh();
          return true;
        }

        if (saveResult.status === "unchanged") {
          toast.info(t("save.unchanged"));
          return true;
        }

        if (saveResult.status === "reconnect") {
          toast.error(t("save.reconnect_required"), {
            action: {
              label: t("save.reconnect_action"),
              onClick: () => router.push("/dashboard/settings?tab=connected"),
            },
          });
          return false;
        }

        if (saveResult.status === "invalid") {
          const field = saveResult.field;
          let message: string;
          if (field === "phone") {
            message = t("save.invalid_phone");
          } else if (field === "websiteUrl") {
            message = t("save.invalid_website_url");
          } else if (field === "description") {
            message = t("save.invalid_description");
          } else if (field === "regularHours" || field === "specialHours") {
            message = t("save.invalid_hours");
          } else {
            message = saveResult.reason || t("save.generic_error");
          }
          toast.error(message);
          return false;
        }

        if (saveResult.status === "rejected") {
          toast.error(
            t("save.rejected", { message: saveResult.googleMessage }),
          );
          return false;
        }

        return false;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : t("save.generic_error");
        toast.error(message);
        return false;
      } finally {
        setIsUpdating(false);
      }
    },
    [locationId, data, router, t],
  );

  return {
    data,
    updateSection,
    isUpdating,
  };
}
