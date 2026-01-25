// app/data/posts.ts
// Data Access Layer for Posts
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import { posts, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, desc, count, type SQL } from "drizzle-orm";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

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

    // 4. Get total count (all posts for this location - for stats)
    const [{ allPostsCount }] = await db
      .select({
        allPostsCount: count(),
      })
      .from(posts)
      .where(eq(posts.locationId, locationId));

    // 5. Get filtered count (for pagination)
    const [{ filteredCount }] = await db
      .select({
        filteredCount: count(),
      })
      .from(posts)
      .where(whereClause);

    // 6. Fetch posts with pagination and filters
    const locationPosts = await db.query.posts.findMany({
      where: whereClause,
      orderBy: [desc(posts.createdAt)],
      limit: limit,
      offset: offset,
    });

    // 7. Map to UI format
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
      createTime: post.createdAt?.toISOString() || new Date().toISOString(),
      updateTime: post.updatedAt?.toISOString() || new Date().toISOString(),
      scheduledAt: post.scheduledAt?.toISOString() || null,
      viewCount: post.viewCount || 0,
      clickCount: post.clickCount || 0,
    }));

    // 8. Get stats (from ALL posts, not filtered)
    const allPosts = await db.query.posts.findMany({
      where: eq(posts.locationId, locationId),
      columns: {
        state: true,
        viewCount: true,
      },
    });

    const liveCount = allPosts.filter((p) => p.state === "LIVE").length;
    const scheduledCount = allPosts.filter(
      (p) => p.state === "SCHEDULED",
    ).length;
    const totalViews = allPosts.reduce((acc, p) => acc + (p.viewCount || 0), 0);

    // 9. Determine pagination metadata
    const hasMore = offset + locationPosts.length < filteredCount;
    const totalPages = Math.ceil(filteredCount / limit);

    // 10. Build stats object
    const stats: PostsStats = {
      live: liveCount,
      scheduled: scheduledCount,
      totalViews,
    };

    // 11. Return complete posts data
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
