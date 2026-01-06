// Location Data Types
// Used by LocationDetailCard, LocationsContainer, and LocationsSplitView

interface Address {
  addressLines?: string[] | null;
  locality?: string | null;
  administrativeArea?: string | null;
  postalCode?: string | null;
  regionCode?: string | null;
}

interface Metadata {
  mapsUri?: string | null;
  placeId?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
}

interface TimePeriod {
  openDay: string;
  closeDay: string;
  openTime?: { hours?: number; minutes?: number };
  closeTime?: { hours?: number; minutes?: number };
}

interface RegularHours {
  periods?: TimePeriod[] | null;
}

export interface SocialProfiles {
  facebook?: string | null;
  instagram?: string | null;
  linkedin?: string | null;
  twitter?: string | null;
  youtube?: string | null;
  tiktok?: string | null;
  pinterest?: string | null;
}

export interface AdditionalCategory {
  displayName: string;
  categoryId: string;
}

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
  description?: string | null;
  // Additional fields for profile score calculation
  additionalCategories?: AdditionalCategory[] | null;
  latitude?: string | null;
  longitude?: string | null;
  serviceArea?: ServiceArea | null;
  socialProfiles?: SocialProfiles | null;
}

export interface ServiceArea {
  businessType?: string;
  places?: {
    placeInfos?: Array<{ placeName: string }>;
  };
}
