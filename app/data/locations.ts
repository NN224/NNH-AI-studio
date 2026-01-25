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
} from "@/lib/db/schema";
import {
  eq,
  inArray,
  sql,
  and,
  count,
  desc,
  asc,
  ilike,
  max,
} from "drizzle-orm";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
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

// ============================================================================
// UUID Validation
// ============================================================================

/**
 * Validates UUID format to prevent SQL injection
 * @param id - String to validate
 * @returns true if valid UUID format
 */
function isValidUUID(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id,
  );
}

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
 * Pagination options for locations query
 */
export type LocationsPaginationOptions = {
  page?: number; // 1-based page number
  limit?: number; // Items per page (default: 20, max: 100)
  search?: string; // Search by location name
  sortBy?: "name" | "rating" | "reviews" | "lastSync"; // Sort field
  sortOrder?: "asc" | "desc"; // Sort direction
};

/**
 * Paginated result type for getLocationsPaginated function
 */
export type PaginatedLocationsResult = {
  locations: LocationWithStats[];
  hasGoogleAccount: boolean;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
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

  // 5. Format data (Data Mapping with type assertions for JSONB fields)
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
 * Get locations with pagination, search, and sorting support
 *
 * Use this function when dealing with users who have many locations (100+)
 * or when you need search/filter functionality.
 *
 * @param options - Pagination, search, and sort options
 * @returns Paginated locations with metadata
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const data = await getLocationsPaginated({
 *   page: 1,
 *   limit: 20,
 *   search: "Dubai",
 *   sortBy: "rating",
 *   sortOrder: "desc"
 * });
 * ```
 */
export const getLocationsPaginated = cache(
  async (
    options: LocationsPaginationOptions = {},
  ): Promise<PaginatedLocationsResult | null> => {
    // Parse and validate options
    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(100, Math.max(1, options.limit ?? 20));
    const offset = (page - 1) * limit;
    const search = options.search?.trim() || null;
    const sortBy = options.sortBy ?? "name";
    const sortOrder = options.sortOrder ?? "asc";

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

    // 2. Fetch connected Google accounts
    const googleUserAccounts = await db
      .select({
        id: googleAccounts.id,
        status: googleAccounts.status,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, userId));

    if (googleUserAccounts.length === 0) {
      return {
        locations: [],
        hasGoogleAccount: false,
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
          hasNext: false,
          hasPrevious: false,
        },
      };
    }

    const activeAccountIds = googleUserAccounts.map((a) => a.id);

    // 3. Build base query conditions
    const baseConditions = search
      ? and(
          inArray(locations.accountId, activeAccountIds),
          ilike(locations.locationName, `%${search}%`),
        )
      : inArray(locations.accountId, activeAccountIds);

    // 4. Get total count for pagination
    const totalResult = await db
      .select({ count: count() })
      .from(locations)
      .where(baseConditions);

    const total = Number(totalResult[0]?.count ?? 0);
    const totalPages = Math.ceil(total / limit);

    // 5. Determine sort column and order
    const getSortColumn = () => {
      switch (sortBy) {
        case "rating":
          return locations.averageRating;
        case "reviews":
          return locations.totalReviewCount;
        case "lastSync":
          return locations.lastSyncAt;
        case "name":
        default:
          return locations.locationName;
      }
    };

    const sortColumn = getSortColumn();
    const orderFn = sortOrder === "desc" ? desc : asc;

    // 6. Fetch paginated locations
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
      .where(baseConditions)
      .orderBy(orderFn(sortColumn))
      .limit(limit)
      .offset(offset);

    // 7. Fetch pending reviews count for current page locations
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

    // 8. Format data (with type assertions for JSONB fields)
    const formattedLocations: LocationWithStats[] = userLocations.map(
      (loc) => ({
        ...loc,
        address: loc.address as LocationAddress | null,
        regularHours: loc.regularHours as RegularHours | null,
        specialHours: loc.specialHours as SpecialHourPeriod[] | null,
        metadata: loc.metadata as LocationMetadata | null,
        additionalCategories: loc.additionalCategories as
          | AdditionalCategory[]
          | null,
        serviceArea: loc.serviceArea as ServiceArea | null,
        socialProfiles: loc.socialProfiles as SocialProfiles | null,
        pendingReviewsCount: pendingCountsMap.get(loc.id) ?? 0,
      }),
    );

    // 9. Check if user has connected account
    const hasConnected = googleUserAccounts.some(
      (a) => a.status === "connected",
    );

    return {
      locations: formattedLocations,
      hasGoogleAccount: hasConnected,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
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

    // 5. Fetch last photo date from media table
    const lastPhotoResult = await db
      .select({
        lastDate: max(media.createdAt),
      })
      .from(media)
      .where(eq(media.locationId, locationId));

    // 6. Fetch last post date (prefer publishedAt, fallback to createdAt)
    const lastPostResult = await db
      .select({
        lastDate: sql<Date | null>`COALESCE(MAX(${posts.publishedAt}), MAX(${posts.createdAt}))`,
      })
      .from(posts)
      .where(eq(posts.locationId, locationId));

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
