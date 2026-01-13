// lib/types/location.ts
// Centralized type definitions for Location JSONB fields
// These types replace `unknown` with proper type safety

/**
 * Postal address structure (Google Business Profile format)
 */
export interface LocationAddress {
  addressLines?: string[] | null;
  locality?: string | null; // City
  administrativeArea?: string | null; // State/Province
  postalCode?: string | null;
  regionCode?: string | null; // Country code (e.g., "AE", "US")
  languageCode?: string | null;
}

/**
 * Time structure for business hours
 */
export interface TimeOfDay {
  hours?: number; // 0-23
  minutes?: number; // 0-59
}

/**
 * Single period of business hours
 * Note: openDay and closeDay are required strings when the period is defined
 */
export interface TimePeriod {
  openDay: string; // "MONDAY", "TUESDAY", etc.
  closeDay: string;
  openTime?: TimeOfDay;
  closeTime?: TimeOfDay;
}

/**
 * Regular business hours
 */
export interface RegularHours {
  periods?: TimePeriod[] | null;
}

/**
 * Special hours (holidays, events, etc.)
 */
export interface SpecialHourPeriod {
  startDate?: {
    year: number;
    month: number; // 1-12
    day: number; // 1-31
  };
  endDate?: {
    year: number;
    month: number;
    day: number;
  };
  isClosed?: boolean;
  openTime?: TimeOfDay;
  closeTime?: TimeOfDay;
}

/**
 * Additional business category
 */
export interface AdditionalCategory {
  displayName: string;
  categoryId: string;
}

/**
 * Service area configuration
 */
export interface ServiceArea {
  businessType?:
    | "CUSTOMER_LOCATION_ONLY"
    | "CUSTOMER_AND_BUSINESS_LOCATION"
    | null;
  places?: {
    placeInfos?: Array<{
      placeName?: string | null;
      placeId?: string | null;
    }> | null;
  } | null;
  regionCode?: string | null;
}

/**
 * Social media profiles
 */
export interface SocialProfiles {
  facebook?: string | null;
  instagram?: string | null;
  linkedin?: string | null;
  twitter?: string | null;
  youtube?: string | null;
  tiktok?: string | null;
  pinterest?: string | null;
}

/**
 * Location metadata (additional info from Google)
 */
export interface LocationMetadata {
  logoUrl?: string | null;
  coverUrl?: string | null;
  googleMapsUrl?: string | null;
  newReviewUrl?: string | null;
  canDelete?: boolean;
  canOperateLocalPost?: boolean;
  canModifyServiceList?: boolean;
  canHaveFoodMenus?: boolean;
  canOperateLodgingData?: boolean;
  canHaveBusinessCalls?: boolean;
  hasPendingEdits?: boolean;
  hasVoiceOfMerchant?: boolean;
  mapsUri?: string | null;
  newReviewUri?: string | null;
  placeId?: string | null;
}

/**
 * Autonomous AI settings for a location
 */
export interface AutonomousSettings {
  autoReplyPositive?: boolean;
  autoReplyNegative?: boolean;
  monitorRatings?: boolean;
  createTickets?: boolean;
  notifyOnAnomaly?: boolean;
  maxActionsPerDay?: number;
  requireApprovalFor?: string[];
}

/**
 * Location-specific settings
 */
export interface LocationSettings {
  language?: string;
  timezone?: string;
  replyTemplate?: string;
  autoReplyEnabled?: boolean;
  notificationsEnabled?: boolean;
  weeklyReportEnabled?: boolean;
}

// Re-export for convenience
export type { LocationAddress as Address, RegularHours as BusinessHours };
