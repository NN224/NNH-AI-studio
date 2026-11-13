import type {
  LocationAddress,
  RegularHours,
  SpecialHourPeriod,
  SocialProfiles,
  AdditionalCategory,
  ServiceArea,
  LocationMetadata,
} from "@/lib/types/location";

export interface LocationData {
  id: string;
  locationName: string;
  storeCode?: string | null;
  address: LocationAddress | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  primaryCategory: string | null;
  lastSyncAt: Date | null;
  isSyncing: boolean | null;
  pausedAt?: Date | null;
  /** False: Google does not report it live; shown as NotLiveLocationCard only. */
  isLiveOnGoogle: boolean;
  /** False: its Google account is disconnected or expired. Absent = connected. */
  isAccountConnected?: boolean;
  pendingReviewsCount?: number;
  metadata?: LocationMetadata | null;
  phone?: string | null;
  websiteUrl?: string | null;
  regularHours?: RegularHours | null;
  specialHours?: SpecialHourPeriod[] | null;
  description?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  additionalCategories?: AdditionalCategory[] | null;
  latitude?: string | null;
  longitude?: string | null;
  serviceArea?: ServiceArea | null;
  socialProfiles?: SocialProfiles | null;
  /** The one profile completeness number, computed by getLocations. */
  profilePercent?: number;
}
