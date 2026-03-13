// app/data/posts.ts
// Data Access Layer for Posts
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import { posts, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, desc, count, type SQL } from "drizzle-orm";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isValidUUID } from "@/lib/utils/validation";

// ============================================================================
// Types
// ============================================================================

/**
 * Post type (topic type)
 */
export type PostTopicType = "STANDARD" | "EVENT" | "OFFER" | "ALERT";

/**
 * Post state
 */
export type PostState =
  | "LIVE"
  | "SCHEDULED"
  | "EXPIRED"
  | "REJECTED"
  | "PROCESSING";

/**
 * Post data with UI-friendly fields
 */
export type PostData = {
  id: string;
  googlePostId: string | null;
  topicType: PostTopicType;
  summary: string;
  callToAction: {
    actionType: string;
    url?: string;
  } | null;
  event: {
    title: string;
    schedule: {
      startDate: string;
      startTime?: string;
      endDate?: string;
      endTime?: string;
    };
  } | null;
  offer: {
    couponCode?: string;
    redeemOnlineUrl?: string;
    termsConditions?: string;
  } | null;
  mediaItems:
    | {
        googleUrl: string;
        mediaFormat: string;
      }[]
    | null;
  state: PostState;
  searchUrl: string | null;
  createTime: string; // ISO string
  updateTime: string; // ISO string
  scheduledAt: string | null; // ISO string
  viewCount: number;
  clickCount: number;
};

/**
 * Posts statistics
 */
export type PostsStats = {
  live: number;
  scheduled: number;
  totalViews: number;
};

/**
 * Posts query result with pagination
 */
export type LocationPostsResult = {
  posts: PostData[];
  totalCount: number; // All posts for this location (for stats)
  filteredCount: number; // Filtered posts count (for pagination)
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
  stats: PostsStats;
};

/**
 * Options for querying posts
 */
export type LocationPostsOptions = {
  locationId: string;
  page?: number;
  limit?: number;
  type?: PostTopicType;
  state?: PostState;
};

// ============================================================================
// Data Access Layer Functions
// ============================================================================

/**
 * Get posts for a location with pagination and filtering
 *
 * Uses React cache to prevent duplicate queries within the same request.
 * Verifies ownership through the locations → google_accounts relationship.
 *
 * @param options - Query options (locationId, page, limit, type, state)
 * @returns {Promise<LocationPostsResult | null>} Posts data with pagination, or null if not found/unauthorized
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const postsData = await getLocationPosts({
 *   locationId: "123",
 *   page: 1,
 *   limit: 20,
 *   type: "STANDARD"
 * });
 * if (!postsData) {
 *   notFound(); // Handle 404
 * }
 * ```
 */
export const getLocationPosts = cache(
  async (
    options: LocationPostsOptions,
  ): Promise<LocationPostsResult | null> => {
    const { locationId, page = 1, limit = 20, type, state } = options;

    if (!isValidUUID(locationId)) {
      return null;
    }

    // 1. Verify authentication
    const supabase = await createClient();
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

    // 3. Build filter conditions
    const offset = (page - 1) * limit;
    const conditions: SQL[] = [eq(posts.locationId, locationId)];

    if (type) {
      conditions.push(eq(posts.topicType, type));
    }

    if (state) {
      conditions.push(eq(posts.state, state));
    }

    const whereClause =
      conditions.length === 1 ? conditions[0] : and(...conditions);

    // 4. Fetch ALL data in parallel (was 4 sequential queries — saves ~400-800ms)
    const [
      [{ allPostsCount }],
      [{ filteredCount }],
      locationPosts,
      allPostsForStats,
    ] = await Promise.all([
      // Total count (all posts for this location - for stats)
      db
        .select({ allPostsCount: count() })
        .from(posts)
        .where(eq(posts.locationId, locationId)),
      // Filtered count (for pagination)
      db.select({ filteredCount: count() }).from(posts).where(whereClause),
      // Paginated posts
      db.query.posts.findMany({
        where: whereClause,
        orderBy: [desc(posts.createdAt)],
        limit: limit,
        offset: offset,
      }),
      // Stats aggregation (state + views)
      db.query.posts.findMany({
        where: eq(posts.locationId, locationId),
        columns: {
          state: true,
          viewCount: true,
        },
      }),
    ]);

    // 5. Map to UI format
    const mappedPosts: PostData[] = locationPosts.map((post) => ({
      id: post.id,
      googlePostId: post.googlePostId,
      topicType: post.topicType as PostTopicType,
      summary: post.summary,
      callToAction: post.callToAction,
      event: post.event,
      offer: post.offer,
      mediaItems: post.mediaItems,
      state: post.state as PostState,
      searchUrl: post.searchUrl,
      createTime: post.createdAt?.toISOString() ?? new Date().toISOString(),
      updateTime: post.updatedAt?.toISOString() ?? new Date().toISOString(),
      scheduledAt: post.scheduledAt?.toISOString() ?? null,
      viewCount: post.viewCount ?? 0,
      clickCount: post.clickCount ?? 0,
    }));

    // 6. Compute stats from parallel-fetched data
    const liveCount = allPostsForStats.filter((p) => p.state === "LIVE").length;
    const scheduledCount = allPostsForStats.filter(
      (p) => p.state === "SCHEDULED",
    ).length;
    const totalViews = allPostsForStats.reduce(
      (acc, p) => acc + (p.viewCount ?? 0),
      0,
    );

    // 7. Determine pagination metadata
    const hasMore = offset + locationPosts.length < filteredCount;
    const totalPages = Math.ceil(filteredCount / limit);

    // 8. Build stats object
    const stats: PostsStats = {
      live: liveCount,
      scheduled: scheduledCount,
      totalViews,
    };

    // 9. Return complete posts data
    return {
      posts: mappedPosts,
      totalCount: allPostsCount,
      filteredCount,
      page,
      pageSize: limit,
      totalPages,
      hasMore,
      stats,
    };
  },
);
