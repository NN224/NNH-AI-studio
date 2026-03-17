// Location Data Types
// Centralized types imported from lib/types/location.ts
// Used by LocationDetailCard, LocationsContainer, and LocationsSplitView

import type {
  LocationAddress,
  RegularHours,
  SpecialHourPeriod,
  SocialProfiles as SocialProfilesType,
  AdditionalCategory as AdditionalCategoryType,
  ServiceArea as ServiceAreaType,
  LocationMetadata,
} from "@/lib/types/location";

// Re-export for backwards compatibility
export type SocialProfiles = SocialProfilesType;
export type AdditionalCategory = AdditionalCategoryType;
export type ServiceArea = ServiceAreaType;

// Local type alias for cleaner code
type Address = LocationAddress;
type Metadata = LocationMetadata;

export interface LocationData {
  id: string;
  locationName: string;
  storeCode?: string | null;
  address: Address | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  primaryCategory: string | null;
  lastSyncAt: Date | null;
  isSyncing: boolean | null;
  pendingReviewsCount?: number;
  metadata?: Metadata | null;
  phone?: string | null;
  websiteUrl?: string | null;
  regularHours?: RegularHours | null;
  specialHours?: SpecialHourPeriod[] | null;
  description?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  // Additional fields for profile score calculation
  additionalCategories?: AdditionalCategory[] | null;
  latitude?: string | null;
  longitude?: string | null;
  serviceArea?: ServiceArea | null;
  socialProfiles?: SocialProfiles | null;
}
