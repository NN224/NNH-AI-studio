// app/data/locations.ts
// Data Access Layer for Locations
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import {
  googleAccounts,
  locations,
  reviews,
  media,
  posts,
  profiles,
} from "@/lib/db/schema";
import { eq, inArray, sql, and, count, max } from "drizzle-orm";
import { cache } from "react";
import { getCachedAuth } from "@/lib/auth";
import { getMaxLocations } from "@/lib/config/subscription-plans";
import { isValidUUID } from "@/lib/utils/validation";
import type {
  LocationAddress,
  RegularHours,
  SpecialHourPeriod,
  AdditionalCategory,
  ServiceArea,
  SocialProfiles,
  LocationMetadata,
  AutonomousSettings,
  LocationSettings,
} from "@/lib/types/location";

/**
 * Location data with pending reviews count
 * Compatible with LocationData interface from components
 *
 * JSONB fields now have proper type definitions for better IDE support and type safety
 */
export type LocationWithStats = {
  id: string;
  accountId: string;
  googleLocationId: string;
  locationName: string;
  storeCode: string | null;
  address: LocationAddress | null;
  primaryCategory: string | null;
  primaryCategoryId: string | null;
  latitude: string | null;
  longitude: string | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  phone: string | null;
  websiteUrl: string | null;
  regularHours: RegularHours | null;
  specialHours: SpecialHourPeriod[] | null;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  metadata: LocationMetadata | null;
  additionalCategories: AdditionalCategory[] | null;
  serviceArea: ServiceArea | null;
  socialProfiles: SocialProfiles | null;
  isSyncing: boolean | null;
  lastSyncAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  // Computed field
  pendingReviewsCount: number;
};

/**
 * Result type for getLocations function
 */
export type LocationsResult = {
  locations: LocationWithStats[];
  hasGoogleAccount: boolean;
};

/**
 * Get all locations for the authenticated user with pending reviews count
 *
 * Uses React cache to prevent duplicate queries within the same request.
 * Optimized to fetch only necessary fields and aggregate review counts efficiently.
 *
 * @returns {Promise<LocationsResult | null>} Locations data with stats, or null if not authenticated
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const data = await getLocations();
 * if (data) {
 *   // Use data.locations and data.hasGoogleAccount
 * }
 * ```
 */
export const getLocations = cache(async (): Promise<LocationsResult | null> => {
  // 1. Verify authentication (cached per request)
  const { userId, isAuthenticated } = await getCachedAuth();
  if (isAuthenticated !== true || (userId ?? "").trim() === "") {
    return null;
  }
  const uid = userId as string;

  // 2. Fetch connected Google accounts (only active accounts)
  const googleUserAccounts = await db
    .select({
      id: googleAccounts.id,
      status: googleAccounts.status,
    })
    .from(googleAccounts)
    .where(eq(googleAccounts.profileId, uid));

  if (googleUserAccounts.length === 0) {
    return { locations: [], hasGoogleAccount: false };
  }

  const activeAccountIds = googleUserAccounts.map((a) => a.id);

  // 3. Fetch locations WITH pending counts in a single query (was 2 sequential queries)
  const userLocations = await db
    .select({
      id: locations.id,
      accountId: locations.accountId,
      googleLocationId: locations.googleLocationId,
      locationName: locations.locationName,
      storeCode: locations.storeCode,
      address: locations.address,
      primaryCategory: locations.primaryCategory,
      primaryCategoryId: locations.primaryCategoryId,
      latitude: locations.latitude,
      longitude: locations.longitude,
      averageRating: locations.averageRating,
      totalReviewCount: locations.totalReviewCount,
      phone: locations.phone,
      websiteUrl: locations.websiteUrl,
      regularHours: locations.regularHours,
      specialHours: locations.specialHours,
      description: locations.description,
      logoUrl: locations.logoUrl,
      coverUrl: locations.coverUrl,
      metadata: locations.metadata,
      additionalCategories: locations.additionalCategories,
      serviceArea: locations.serviceArea,
      socialProfiles: locations.socialProfiles,
      isSyncing: locations.isSyncing,
      lastSyncAt: locations.lastSyncAt,
      createdAt: locations.createdAt,
      updatedAt: locations.updatedAt,
      // Inline subquery for pending count — eliminates a separate round-trip
      pendingReviewsCount: sql<number>`(
        SELECT COUNT(*)::int FROM reviews
        WHERE reviews.location_id = ${locations.id}
        AND reviews.is_replied = false
      )`.as("pending_reviews_count"),
    })
    .from(locations)
    .where(inArray(locations.accountId, activeAccountIds))
    .orderBy(locations.locationName);

  // 4. Format data (Data Mapping with type assertions for JSONB fields)
  const formattedLocations: LocationWithStats[] = userLocations.map((loc) => ({
    ...loc,
    // Type assertions for JSONB fields (Drizzle returns unknown)
    address: loc.address as LocationAddress | null,
    regularHours: loc.regularHours as RegularHours | null,
    specialHours: loc.specialHours as SpecialHourPeriod[] | null,
    metadata: loc.metadata as LocationMetadata | null,
    additionalCategories: loc.additionalCategories as
      | AdditionalCategory[]
      | null,
    serviceArea: loc.serviceArea as ServiceArea | null,
    socialProfiles: loc.socialProfiles as SocialProfiles | null,
    pendingReviewsCount: Number(loc.pendingReviewsCount ?? 0),
  }));

  // 5. Check if user has at least one connected account
  const hasConnected = googleUserAccounts.some((a) => a.status === "connected");

  return {
    locations: formattedLocations,
    hasGoogleAccount: hasConnected,
  };
});

/**
 * Location limit and connected locations count for the authenticated user
 */
export type LocationLimit = {
  max: number | null;
  connected: number;
};

/**
 * Get location limit and connected count for the authenticated user.
 * Connected = number of active locations the user owns; max = null for unlimited.
 */
export const getLocationLimit = cache(
  async (): Promise<LocationLimit | null> => {
    const { userId, isAuthenticated } = await getCachedAuth();
    if (isAuthenticated !== true || (userId ?? "").trim() === "") {
      return null;
    }
    const uid = userId as string;

    const [profile] = await db
      .select({
        subscriptionTier: profiles.subscriptionTier,
        paidLocations: profiles.paidLocations,
      })
      .from(profiles)
      .where(eq(profiles.id, uid))
      .limit(1);

    if (profile === undefined) {
      return null;
    }

    const rawMax = getMaxLocations(
      profile.subscriptionTier,
      profile.paidLocations,
    );
    const max = Number.isFinite(rawMax) ? rawMax : null;

    const [locationCount] = await db
      .select({ count: count() })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(eq(googleAccounts.profileId, uid));

    return {
      max,
      connected: locationCount?.count ?? 0,
    };
  },
);

/**
 * Single location data type (for detail pages)
 * Includes all fields needed for profile, settings, and detail pages
 *
 * JSONB fields now have proper type definitions for better IDE support and type safety
 */
export type LocationDetail = {
  id: string;
  accountId: string;
  googleLocationId: string;
  locationName: string;
  storeCode: string | null;
  address: LocationAddress | null;
  primaryCategory: string | null;
  primaryCategoryId: string | null;
  additionalCategories: AdditionalCategory[] | null;
  serviceArea: ServiceArea | null;
  latitude: string | null;
  longitude: string | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  phone: string | null;
  websiteUrl: string | null;
  regularHours: RegularHours | null;
  specialHours: SpecialHourPeriod[] | null;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  metadata: LocationMetadata | null;
  socialProfiles: SocialProfiles | null;
  settings: LocationSettings | null;
  isSyncing: boolean | null;
  lastSyncAt: Date | null;
  autonomousEnabled: boolean;
  autonomousSettings: AutonomousSettings | null;
  createdAt: Date;
  updatedAt: Date;
  // Computed fields
  pendingReviewsCount: number;
  lastPhotoDate: Date | null;
  lastPostDate: Date | null;
};

/**
 * Minimal location info for headers and navigation
 * Used in layout components to avoid passing full LocationDetail
 */
export type LocationBasicInfo = Pick<
  LocationDetail,
  | "id"
  | "locationName"
  | "primaryCategory"
  | "averageRating"
  | "totalReviewCount"
  | "logoUrl"
> & {
  address: {
    locality?: string | null;
    administrativeArea?: string | null;
  } | null;
  metadata: {
    logoUrl?: string | null;
  } | null;
};

/**
 * Get a single location by ID with ownership verification
 *
 * Uses React cache to prevent duplicate queries within the same request.
 * Verifies ownership through the google_accounts → locations relationship.
 *
 * @param locationId - UUID of the location to fetch
 * @returns {Promise<LocationDetail | null>} Location data, or null if not found/unauthorized
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const location = await getLocation(locationId);
 * if (!location) {
 *   notFound(); // Handle 404
 * }
 * ```
 */
export const getLocation = cache(
  async (locationId: string): Promise<LocationDetail | null> => {
    // 0. Validate UUID format to prevent malformed queries
    if (!isValidUUID(locationId)) {
      return null;
    }

    // 1. Verify authentication (cached per request)
    const { userId, isAuthenticated } = await getCachedAuth();
    if (isAuthenticated !== true || (userId ?? "").trim() === "") {
      return null;
    }
    const uid = userId as string;

    // 2. Fetch location with ownership verification via JOIN
    // Security: Only fetch if the location belongs to a Google account owned by the current user
    const locationData = await db
      .select({
        id: locations.id,
        accountId: locations.accountId,
        googleLocationId: locations.googleLocationId,
        locationName: locations.locationName,
        storeCode: locations.storeCode,
        address: locations.address,
        primaryCategory: locations.primaryCategory,
        primaryCategoryId: locations.primaryCategoryId,
        additionalCategories: locations.additionalCategories,
        serviceArea: locations.serviceArea,
        latitude: locations.latitude,
        longitude: locations.longitude,
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
        phone: locations.phone,
        websiteUrl: locations.websiteUrl,
        regularHours: locations.regularHours,
        specialHours: locations.specialHours,
        description: locations.description,
        logoUrl: locations.logoUrl,
        coverUrl: locations.coverUrl,
        metadata: locations.metadata,
        socialProfiles: locations.socialProfiles,
        settings: locations.settings,
        isSyncing: locations.isSyncing,
        lastSyncAt: locations.lastSyncAt,
        autonomousEnabled: locations.autonomousEnabled,
        autonomousSettings: locations.autonomousSettings,
        createdAt: locations.createdAt,
        updatedAt: locations.updatedAt,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(eq(locations.id, locationId), eq(googleAccounts.profileId, uid)),
      )
      .limit(1);

    const location = locationData[0];

    // 3. Return null if not found (caller should handle with notFound())
    if (location === undefined || location === null) {
      return null;
    }

    // 4. Fetch computed fields IN PARALLEL (was sequential — saves ~300-600ms)
    const [pendingCountResult, lastPhotoResult, lastPostResult] =
      await Promise.all([
        // Pending reviews count
        db
          .select({ count: count() })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              eq(reviews.isReplied, false),
            ),
          ),
        // Last photo date from media table
        db
          .select({ lastDate: max(media.createdAt) })
          .from(media)
          .where(eq(media.locationId, locationId)),
        // Last post date (prefer publishedAt, fallback to createdAt)
        db
          .select({
            lastDate: sql<Date | null>`COALESCE(MAX(${posts.publishedAt}), MAX(${posts.createdAt}))`,
          })
          .from(posts)
          .where(eq(posts.locationId, locationId)),
      ]);

    // Return with type assertions for JSONB fields
    return {
      ...location,
      address: location.address as LocationAddress | null,
      regularHours: location.regularHours as RegularHours | null,
      specialHours: location.specialHours as SpecialHourPeriod[] | null,
      metadata: location.metadata as LocationMetadata | null,
      additionalCategories: location.additionalCategories as
        | AdditionalCategory[]
        | null,
      serviceArea: location.serviceArea as ServiceArea | null,
      socialProfiles: location.socialProfiles as SocialProfiles | null,
      settings: location.settings as LocationSettings | null,
      autonomousSettings:
        location.autonomousSettings as AutonomousSettings | null,
      pendingReviewsCount: Number(pendingCountResult[0]?.count ?? 0),
      lastPhotoDate: lastPhotoResult[0]?.lastDate ?? null,
      lastPostDate: lastPostResult[0]?.lastDate ?? null,
    };
  },
);
