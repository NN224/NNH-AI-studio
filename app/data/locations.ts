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
  locationPerformanceCache,
} from "@/lib/db/schema";
import { eq, inArray, sql, and, count, max, desc } from "drizzle-orm";
import { cache } from "react";
import { getCachedAuth } from "@/lib/auth";
import {
  getMaxLocations,
  normalizePlan,
} from "@/lib/config/subscription-plans";
import {
  resolveAddLocationAction,
  type AddLocationAction,
  type GoogleConnection,
} from "@/lib/locations/add-location-action";
import { isValidUUID } from "@/lib/utils/validation";
import { completenessOf } from "@/lib/profile/completeness";
import {
  lastCompleteDate,
  comparableWindows,
  percentChange,
  trimTrailingUnpublished,
} from "@/lib/google/performance-window";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";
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
type LocationWithStats = {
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
  pausedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  // Computed fields
  pendingReviewsCount: number;
  /** The one profile completeness number (lib/profile/completeness.ts). */
  profilePercent: number;
};

/**
 * Result type for getLocations function
 */
type LocationsResult = {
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
      pausedAt: locations.pausedAt,
      createdAt: locations.createdAt,
      updatedAt: locations.updatedAt,
      attributes: locations.attributes,
      // Profile completeness inputs, counted inline like the pending count below
      logoMediaCount: sql<number>`(SELECT COUNT(*)::int FROM media WHERE media.location_id = ${locations.id} AND media.category = 'LOGO' AND media.google_url <> '')`,
      coverMediaCount: sql<number>`(SELECT COUNT(*)::int FROM media WHERE media.location_id = ${locations.id} AND media.category = 'COVER' AND media.google_url <> '')`,
      galleryCount: sql<number>`(SELECT COUNT(*)::int FROM media WHERE media.location_id = ${locations.id} AND (media.category IS NULL OR media.category NOT IN ('LOGO', 'COVER', 'PROFILE')) AND media.google_url <> '')`,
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
  const formattedLocations: LocationWithStats[] = userLocations.map(
    ({
      attributes,
      logoMediaCount,
      coverMediaCount,
      galleryCount,
      ...loc
    }) => ({
      ...loc,
      profilePercent: completenessOf(
        {
          ...loc,
          address: loc.address as LocationAddress | null,
          regularHours: loc.regularHours as RegularHours | null,
          metadata: loc.metadata as LocationMetadata | null,
          additionalCategories: loc.additionalCategories as
            | AdditionalCategory[]
            | null,
          serviceArea: loc.serviceArea as ServiceArea | null,
          socialProfiles: loc.socialProfiles as SocialProfiles | null,
          attributes,
        },
        {
          logoUrl: Number(logoMediaCount) > 0 ? "media" : null,
          coverUrl: Number(coverMediaCount) > 0 ? "media" : null,
          photoCount: Number(galleryCount),
        },
      ).percentage,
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
    }),
  );

  // 5. Check if user has at least one connected account
  const hasConnected = googleUserAccounts.some((a) => a.status === "connected");

  return {
    locations: formattedLocations,
    hasGoogleAccount: hasConnected,
  };
});

export interface LocationPerformanceSummary {
  totalViews: number;
  totalActions: number;
  viewsTrend: number | null;
  actionsTrend: number | null;
  /** Newest cache row is older than a day; the card refreshes it in the background. */
  isStale: boolean;
}

const PERFORMANCE_STALE_MS = 24 * 60 * 60 * 1000;

/**
 * Batch-load 7-day cached performance metrics from database for multiple locations.
 * Reads already-cached metrics and never calls Google API.
 */
function isCacheStale(fetchedAt: Date | string | null): boolean {
  if (fetchedAt === null) return true;
  return Date.now() - new Date(fetchedAt).getTime() > PERFORMANCE_STALE_MS;
}

export async function getLocationsPerformanceSummary(
  locationIds: string[],
): Promise<Record<string, LocationPerformanceSummary | null>> {
  if (locationIds.length === 0) {
    return {};
  }

  const rows = await db
    .select({
      locationId: locationPerformanceCache.locationId,
      metrics: locationPerformanceCache.metrics,
      fetchedAt: locationPerformanceCache.fetchedAt,
    })
    .from(locationPerformanceCache)
    .where(inArray(locationPerformanceCache.locationId, locationIds))
    .orderBy(desc(locationPerformanceCache.fetchedAt));

  const result: Record<string, LocationPerformanceSummary | null> = {};
  for (const id of locationIds) {
    result[id] = null;
  }

  const rowsByLocation = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = rowsByLocation.get(row.locationId);
    if (list) {
      list.push(row);
    } else {
      rowsByLocation.set(row.locationId, [row]);
    }
  }

  for (const [locId, locRows] of rowsByLocation.entries()) {
    const dailyMap = new Map<string, { views: number; actions: number }>();

    // Sort ascending by fetchedAt so newer rows overwrite older entries
    const sortedRows = [...locRows].sort((a, b) => {
      const timeA = a.fetchedAt ? new Date(a.fetchedAt).getTime() : 0;
      const timeB = b.fetchedAt ? new Date(b.fetchedAt).getTime() : 0;
      return timeA - timeB;
    });

    for (const row of sortedRows) {
      const metrics = row.metrics as CachedPerformanceMetrics | null;
      const dailyBreakdown = metrics?.dailyBreakdown;
      if (Array.isArray(dailyBreakdown)) {
        for (const day of dailyBreakdown) {
          if (day?.date) {
            const views = day.views?.total ?? 0;
            const actions = day.actions?.total ?? 0;
            dailyMap.set(day.date, { views, actions });
          }
        }
      }
    }

    if (dailyMap.size === 0) {
      continue;
    }

    const sortedDaily = Array.from(dailyMap.entries())
      .map(([date, totals]) => ({
        date,
        viewsTotal: totals.views,
        actionsTotal: totals.actions,
        views: { total: totals.views },
        actions: { total: totals.actions },
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const trimmed = trimTrailingUnpublished(sortedDaily);
    const effectiveLastComplete = lastCompleteDate(trimmed);

    if (!effectiveLastComplete) {
      continue;
    }

    const windows = comparableWindows(effectiveLastComplete, 7);
    let currentViews = 0;
    let currentActions = 0;
    let prevViews = 0;
    let prevActions = 0;

    for (const day of sortedDaily) {
      if (
        day.date >= windows.current.start &&
        day.date <= windows.current.end
      ) {
        currentViews += day.viewsTotal;
        currentActions += day.actionsTotal;
      }
      if (
        day.date >= windows.previous.start &&
        day.date <= windows.previous.end
      ) {
        prevViews += day.viewsTotal;
        prevActions += day.actionsTotal;
      }
    }

    result[locId] = {
      totalViews: currentViews,
      totalActions: currentActions,
      viewsTrend: percentChange(currentViews, prevViews),
      actionsTrend: percentChange(currentActions, prevActions),
      isStale: isCacheStale(locRows[0]?.fetchedAt ?? null),
    };
  }

  return result;
}

/**
 * Location limit and connected locations count for the authenticated user
 */
export type LocationLimit = {
  max: number | null;
  connected: number;
  /** Where the single "Add location" button sends this account. */
  addAction: AddLocationAction;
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
        stripeCustomerId: profiles.stripeCustomerId,
      })
      .from(profiles)
      .where(eq(profiles.id, uid))
      .limit(1);

    if (profile === undefined) {
      return null;
    }

    const accountRows = await db
      .select({ status: googleAccounts.status })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, uid));
    const google: GoogleConnection = accountRows.some(
      (a) => a.status === "connected",
    )
      ? "connected"
      : accountRows.length > 0
        ? "expired"
        : "none";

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

    const connected = locationCount?.count ?? 0;
    return {
      max,
      connected,
      addAction: resolveAddLocationAction({
        google,
        connected,
        max,
        plan: normalizePlan(profile.subscriptionTier),
        hasStripeCustomer: (profile.stripeCustomerId ?? "") !== "",
      }),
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
  pausedAt: Date | null;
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
        pausedAt: locations.pausedAt,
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
