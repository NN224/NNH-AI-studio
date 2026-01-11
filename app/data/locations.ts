// app/data/locations.ts
// Data Access Layer for Locations
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { eq, inArray, sql, and, count } from "drizzle-orm";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * Location data with pending reviews count
 * Compatible with LocationData interface from components
 */
export type LocationWithStats = {
  id: string;
  accountId: string;
  googleLocationId: string;
  locationName: string;
  storeCode: string | null;
  address: unknown | null; // JSONB type - Address interface
  primaryCategory: string | null;
  primaryCategoryId: string | null;
  latitude: string | null;
  longitude: string | null;
  averageRating: string | null;
  totalReviewCount: number | null; // Compatible with LocationData interface
  phone: string | null;
  websiteUrl: string | null;
  regularHours: unknown | null; // JSONB type - RegularHours interface
  specialHours: unknown | null; // JSONB type
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  metadata: unknown | null; // JSONB type - Metadata interface
  additionalCategories: unknown | null; // JSONB type - AdditionalCategory[]
  serviceArea: unknown | null; // JSONB type - ServiceArea interface
  socialProfiles: unknown | null; // JSONB type - SocialProfiles interface
  isSyncing: boolean | null; // Compatible with LocationData interface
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
  // 1. Verify authentication
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const userId = user.id;

  // 2. Fetch connected Google accounts (only active accounts)
  const googleUserAccounts = await db
    .select({
      id: googleAccounts.id,
      status: googleAccounts.status,
    })
    .from(googleAccounts)
    .where(eq(googleAccounts.profileId, userId));

  if (googleUserAccounts.length === 0) {
    return { locations: [], hasGoogleAccount: false };
  }

  const activeAccountIds = googleUserAccounts.map((a) => a.id);

  // 3. Fetch locations (optimized query - select all fields needed by LocationData)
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
    })
    .from(locations)
    .where(inArray(locations.accountId, activeAccountIds))
    .orderBy(locations.locationName);

  // 4. Fetch pending reviews count (optimized aggregate query)
  const locationIds = userLocations.map((l) => l.id);
  const pendingCountsMap = new Map<string, number>();

  if (locationIds.length > 0) {
    const pendingCounts = await db
      .select({
        locationId: reviews.locationId,
        count: sql<number>`count(*)::int`,
      })
      .from(reviews)
      .where(
        and(
          inArray(reviews.locationId, locationIds),
          eq(reviews.isReplied, false),
        ),
      )
      .groupBy(reviews.locationId);

    pendingCounts.forEach((p) => {
      pendingCountsMap.set(p.locationId, Number(p.count));
    });
  }

  // 5. Format data (Data Mapping)
  const formattedLocations: LocationWithStats[] = userLocations.map((loc) => ({
    ...loc,
    pendingReviewsCount: pendingCountsMap.get(loc.id) ?? 0,
  }));

  // 6. Check if user has at least one connected account
  const hasConnected = googleUserAccounts.some((a) => a.status === "connected");

  return {
    locations: formattedLocations,
    hasGoogleAccount: hasConnected,
  };
});

/**
 * Single location data type (for detail pages)
 * Includes all fields needed for profile, settings, and detail pages
 */
export type LocationDetail = {
  id: string;
  accountId: string;
  googleLocationId: string;
  locationName: string;
  storeCode: string | null;
  address: unknown | null; // JSONB type - Address interface
  primaryCategory: string | null;
  primaryCategoryId: string | null;
  additionalCategories: unknown | null; // JSONB type - AdditionalCategory[]
  serviceArea: unknown | null; // JSONB type - ServiceArea interface
  latitude: string | null;
  longitude: string | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  phone: string | null;
  websiteUrl: string | null;
  regularHours: unknown | null; // JSONB type - RegularHours interface
  specialHours: unknown | null; // JSONB type
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  metadata: unknown | null; // JSONB type - Metadata interface
  socialProfiles: unknown | null; // JSONB type - SocialProfiles interface
  settings: unknown | null; // JSONB type - LocationSettings
  isSyncing: boolean | null;
  lastSyncAt: Date | null;
  autonomousEnabled: boolean;
  autonomousSettings: unknown | null; // JSONB type
  createdAt: Date;
  updatedAt: Date;
  // Computed field
  pendingReviewsCount: number;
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
    // 1. Verify authentication
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const userId = user.id;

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
        and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
      )
      .limit(1);

    const location = locationData[0];

    // 3. Return null if not found (caller should handle with notFound())
    if (!location) {
      return null;
    }

    // 4. Fetch pending reviews count for this location
    const pendingCountResult = await db
      .select({
        count: count(),
      })
      .from(reviews)
      .where(
        and(eq(reviews.locationId, locationId), eq(reviews.isReplied, false)),
      );

    return {
      ...location,
      pendingReviewsCount: Number(pendingCountResult[0]?.count ?? 0),
    };
  },
);
