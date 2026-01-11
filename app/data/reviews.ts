// app/data/reviews.ts
// Data Access Layer for Reviews
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import { reviews, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, desc, sql, count, lt, or, ilike } from "drizzle-orm";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// ============================================================================
// Types
// ============================================================================

/**
 * Review data type (for detail pages and lists)
 * Includes all fields needed for review cards and management
 */
export type ReviewData = {
  id: string;
  locationId: string;
  googleReviewId: string;
  reviewerName: string;
  reviewerPhotoUrl: string | null;
  starRating: number;
  comment: string | null;
  reply: string | null;
  isReplied: boolean;
  reviewDate: Date;
  createdAt: Date;
};

/**
 * Reviews result with pagination and stats
 */
export type ReviewsResult = {
  reviews: ReviewData[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    filteredCount: number;
    pendingCount: number;
    repliedCount: number;
    hasMore: boolean;
  };
  stats: {
    averageRating: number;
    totalCount: number;
    pendingCount: number;
    repliedCount: number;
  };
};

/**
 * Reviews query options
 */
export type ReviewsQueryOptions = {
  locationId: string;
  page?: number;
  pageSize?: number;
  filter?: "all" | "pending" | "replied" | "negative";
  search?: string;
};

// ============================================================================
// Data Access Layer Functions
// ============================================================================

/**
 * Get reviews for a location with pagination, filtering, and stats
 *
 * Uses React cache to prevent duplicate queries within the same request.
 * Verifies ownership through the locations → google_accounts relationship.
 *
 * @param options - Query options (locationId, page, pageSize, filter, search)
 * @returns {Promise<ReviewsResult | null>} Reviews data with pagination and stats, or null if not found/unauthorized
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const result = await getLocationReviews({
 *   locationId: "123",
 *   page: 1,
 *   pageSize: 20,
 *   filter: "pending",
 *   search: "slow service"
 * });
 * if (!result) {
 *   notFound(); // Handle 404
 * }
 * ```
 */
export const getLocationReviews = cache(
  async (options: ReviewsQueryOptions): Promise<ReviewsResult | null> => {
    const {
      locationId,
      page = 1,
      pageSize = 50,
      filter = "all",
      search,
    } = options;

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

    // 2. Verify ownership via JOIN (Security: Only fetch if location belongs to user's Google account)
    const ownershipCheck = await db
      .select({
        id: locations.id,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
      )
      .limit(1);

    if (ownershipCheck.length === 0) {
      return null; // Not found or unauthorized
    }

    // 3. Get location for average rating
    const [locationData] = await db
      .select({
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    // 4. Build conditions for filtering
    const conditions = [eq(reviews.locationId, locationId)];

    if (filter === "pending") {
      conditions.push(eq(reviews.isReplied, false));
    } else if (filter === "replied") {
      conditions.push(eq(reviews.isReplied, true));
    } else if (filter === "negative") {
      conditions.push(lt(reviews.starRating, 3));
    }

    if (search?.trim()) {
      conditions.push(
        or(
          ilike(reviews.reviewerName, `%${search.trim()}%`),
          ilike(reviews.comment, `%${search.trim()}%`),
        )!,
      );
    }

    // 5. Get counts (total, replied, filtered)
    const [{ totalCount }] = await db
      .select({ totalCount: count() })
      .from(reviews)
      .where(eq(reviews.locationId, locationId));

    const [{ repliedCount }] = await db
      .select({ repliedCount: count() })
      .from(reviews)
      .where(
        and(eq(reviews.locationId, locationId), eq(reviews.isReplied, true)),
      );

    const [{ filteredCount }] = await db
      .select({ filteredCount: count() })
      .from(reviews)
      .where(and(...conditions));

    const pendingCount = Number(totalCount) - Number(repliedCount);

    // 6. Calculate pagination
    const offset = (page - 1) * pageSize;

    // 7. Fetch paginated reviews
    const reviewsData = await db
      .select({
        id: reviews.id,
        locationId: reviews.locationId,
        googleReviewId: reviews.googleReviewId,
        reviewerName: reviews.reviewerName,
        reviewerPhotoUrl: reviews.reviewerPhotoUrl,
        starRating: reviews.starRating,
        comment: reviews.comment,
        reply: reviews.reply,
        isReplied: reviews.isReplied,
        reviewDate: reviews.reviewDate,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .where(and(...conditions))
      .orderBy(desc(reviews.reviewDate))
      .limit(pageSize)
      .offset(offset);

    // 8. Calculate average rating (use from location if available, otherwise 0)
    const averageRating = locationData?.averageRating
      ? parseFloat(locationData.averageRating)
      : 0;

    // 9. Return result with pagination and stats
    // Map isReplied from boolean | null to boolean (default false)
    const mappedReviews: ReviewData[] = reviewsData.map((review) => ({
      ...review,
      isReplied: review.isReplied ?? false,
    }));

    return {
      reviews: mappedReviews,
      pagination: {
        page,
        pageSize,
        totalCount: Number(totalCount),
        filteredCount: Number(filteredCount),
        pendingCount: Number(pendingCount),
        repliedCount: Number(repliedCount),
        hasMore: offset + reviewsData.length < Number(filteredCount),
      },
      stats: {
        averageRating,
        totalCount: Number(totalCount),
        pendingCount: Number(pendingCount),
        repliedCount: Number(repliedCount),
      },
    };
  },
);

/**
 * Get simple reviews list for a location (without pagination)
 * Useful for initial loads or when you only need a few reviews
 *
 * @param locationId - UUID of the location
 * @param limit - Maximum number of reviews to fetch (default: 50)
 * @returns {Promise<ReviewData[] | null>} Array of reviews, or null if not found/unauthorized
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const reviews = await getLocationReviewsSimple(locationId, 20);
 * if (!reviews) {
 *   // Handle unauthorized
 * }
 * ```
 */
export const getLocationReviewsSimple = cache(
  async (locationId: string, limit = 50): Promise<ReviewData[] | null> => {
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

    // 2. Verify ownership via JOIN (Security: Only fetch if location belongs to user's Google account)
    const ownershipCheck = await db
      .select({
        id: locations.id,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
      )
      .limit(1);

    if (ownershipCheck.length === 0) {
      return null; // Not found or unauthorized
    }

    // 3. Fetch reviews
    const reviewsData = await db
      .select({
        id: reviews.id,
        locationId: reviews.locationId,
        googleReviewId: reviews.googleReviewId,
        reviewerName: reviews.reviewerName,
        reviewerPhotoUrl: reviews.reviewerPhotoUrl,
        starRating: reviews.starRating,
        comment: reviews.comment,
        reply: reviews.reply,
        isReplied: reviews.isReplied,
        reviewDate: reviews.reviewDate,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .where(eq(reviews.locationId, locationId))
      .orderBy(desc(reviews.reviewDate))
      .limit(limit);

    // Map isReplied from boolean | null to boolean (default false)
    const mappedReviews: ReviewData[] = reviewsData.map((review) => ({
      ...review,
      isReplied: review.isReplied ?? false,
    }));

    return mappedReviews;
  },
);
