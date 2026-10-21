/**
 * Sync Posts Inngest Function
 * Fetches existing posts from Google Business Profile and syncs to local database
 */

import { inngest } from "../client";
import { db } from "@/lib/db";
import { posts, locations } from "@/lib/db/schema";
import { and, eq, inArray, lt } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import {
  getValidAccessToken,
  GoogleApiError,
  isGoogleApiError,
} from "@/lib/google/api-client";
import {
  listPosts,
  buildParentResourceName,
  type LocalPost as GoogleLocalPost,
} from "@/lib/google/posts";
import { findStalePostIds } from "@/lib/posts/stale-posts";

// ============================================================================
// Dead Letter Handler for Posts Sync
// ============================================================================

/**
 * Handles permanent posts sync failures for a specific location.
 */
async function handlePostsSyncFailure(
  locationId: string,
  error: Error,
  logger: {
    error: (msg: string, data?: unknown) => void;
    info: (msg: string) => void;
  },
): Promise<void> {
  logger.error(
    `🚨 [Dead Letter] Posts sync failed permanently for location: ${locationId}`,
    {
      error: error.message,
    },
  );

  try {
    await db
      .update(locations)
      .set({
        isSyncing: false,
        lastSyncStatus: "failed",
        lastSyncError: `Posts sync: ${error.message}`.substring(0, 500),
        updatedAt: new Date(),
      })
      .where(eq(locations.id, locationId));

    logger.info(`[Dead Letter] Reset sync state for location ${locationId}`);
  } catch (dbError) {
    logger.error(`[Dead Letter] Failed to reset posts sync state: ${dbError}`);
  }
}

/**
 * Maps googlePostId -> local post id for the given Google posts in one query
 * per chunk, instead of one findFirst per post. googlePostId is globally
 * unique, so (like the old per-post lookup) this is not scoped by location.
 */
async function loadExistingPostIds(
  googlePostIds: string[],
): Promise<Map<string, string>> {
  const CHUNK_SIZE = 500;
  const existing = new Map<string, string>();

  for (let i = 0; i < googlePostIds.length; i += CHUNK_SIZE) {
    const chunk = googlePostIds.slice(i, i + CHUNK_SIZE);
    const rows = await db
      .select({ id: posts.id, googlePostId: posts.googlePostId })
      .from(posts)
      .where(inArray(posts.googlePostId, chunk));

    for (const row of rows) {
      if (row.googlePostId !== null) {
        existing.set(row.googlePostId, row.id);
      }
    }
  }

  return existing;
}

// ============================================================================
// Sync Posts Function
// ============================================================================

export const syncPosts = inngest.createFunction(
  {
    id: "sync-posts",
    name: "Sync Posts from Google",
    retries: 2,
    concurrency: {
      limit: 3,
      key: "event.data.locationId",
    },
    onFailure: async ({ event, error, logger }) => {
      // Dead Letter Handler - called after all retries are exhausted
      const locationId = event.data.event.data.locationId;
      await handlePostsSyncFailure(locationId, error, logger);
    },
  },
  { event: "resource/posts.sync" },
  async ({ event, step, logger }) => {
    const { locationId } = event.data;

    // Step 1: Get location and account data
    const locationData = await step.run("fetch-location", async () => {
      const location = await db.query.locations.findFirst({
        where: eq(locations.id, locationId),
        columns: { googleLocationId: true, pausedAt: true },
        with: {
          account: {
            columns: {
              id: true,
              accessToken: true,
              refreshToken: true,
              tokenExpiresAt: true,
              googleAccountId: true,
            },
          },
        },
      });

      if (!location) {
        throw new NonRetriableError(`Location not found: ${locationId}`);
      }

      return location;
    });

    if (locationData.pausedAt !== null) {
      logger.info(`Location ${locationId} is paused; skipping posts sync`);
      return { skipped: "paused" };
    }

    if (!locationData.googleLocationId) {
      throw new NonRetriableError("Location is not synced with Google");
    }

    // Step 2: Mark sync as in progress
    await step.run("mark-sync-in-progress", async () => {
      await db
        .update(locations)
        .set({ lastSyncStatus: "in_progress" })
        .where(eq(locations.id, locationId));
    });

    // Step 2: Get valid access token
    const accessToken = await step.run("get-access-token", async () => {
      const account = locationData.account;

      if (
        account.refreshToken === null ||
        account.refreshToken === undefined ||
        account.refreshToken === ""
      ) {
        throw new NonRetriableError("No refresh token available");
      }

      // Convert tokenExpiresAt to Date if it's a string
      const tokenExpiresAt =
        account.tokenExpiresAt !== null && account.tokenExpiresAt !== undefined
          ? typeof account.tokenExpiresAt === "string"
            ? new Date(account.tokenExpiresAt)
            : account.tokenExpiresAt
          : null;

      const token = await getValidAccessToken({
        id: account.id,
        accessToken:
          (account.accessToken ?? "") !== "" ? (account.accessToken ?? "") : "",
        refreshToken: account.refreshToken,
        tokenExpiresAt,
      });

      if (
        token === null ||
        token === undefined ||
        (typeof token === "string" && token === "")
      ) {
        throw new NonRetriableError("Failed to get valid access token");
      }

      return token;
    });

    // Step 3: Fetch all posts from Google (with pagination)
    const { posts: googlePosts, fetchComplete } = await step.run(
      "fetch-google-posts",
      async () => {
        const parentResourceName = buildParentResourceName(
          locationData.googleLocationId!,
          (locationData.account.googleAccountId ?? "") !== ""
            ? (locationData.account.googleAccountId ?? undefined)
            : undefined,
        );

        const MAX_PAGES = 50;
        const allPosts: GoogleLocalPost[] = [];
        let pageToken: string | undefined;
        let pageCount = 0;
        let fetchComplete = false;

        try {
          do {
            pageCount++;
            if (pageCount > MAX_PAGES) {
              break;
            }

            const result = await listPosts(parentResourceName, accessToken, {
              pageSize: 100,
              pageToken,
            });

            if (result.localPosts !== null && result.localPosts !== undefined) {
              allPosts.push(...result.localPosts);
            }

            pageToken = result.nextPageToken;
            if (
              pageToken === null ||
              pageToken === undefined ||
              pageToken === ""
            ) {
              fetchComplete = true;
              break;
            }
          } while (
            pageToken !== null &&
            pageToken !== undefined &&
            pageToken !== ""
          );

          return { posts: allPosts, fetchComplete };
        } catch (error) {
        // Handle GoogleApiError with intelligent retry logic
        if (isGoogleApiError(error)) {
          const apiError = error as GoogleApiError;

          // Rate limit / quota errors - retryable
          if (
            apiError.code === "RATE_LIMITED" ||
            apiError.code === "QUOTA_EXCEEDED"
          ) {
            // Throw to let Inngest retry with exponential backoff
            throw apiError;
          }

          // Auth errors - non-retryable
          if (
            apiError.code === "UNAUTHORIZED" ||
            apiError.code === "FORBIDDEN"
          ) {
            throw new NonRetriableError(
              `Google rejected the request (${apiError.code}) for account ${locationData.account.id}; status left unchanged, the next token refresh decides`,
            );
          }

          // Server errors (5xx) - retryable
          if (
            apiError.code === "SERVER_ERROR" ||
            apiError.code === "NETWORK_ERROR"
          ) {
            throw apiError;
          }

          // Other errors (400, 404, etc.) - non-retryable
          if (!apiError.isRetryable) {
            throw new NonRetriableError(
              `Google API error: ${apiError.toUserMessage()}`,
            );
          }

          // Default: let it retry
          throw apiError;
        }

        // Non-GoogleApiError - rethrow
        throw error;
      }
    });

    // Step 4: Upsert posts to database
    const syncResult = await step.run("upsert-posts", async () => {
      let created = 0;
      let updated = 0;
      const skipped = 0;

      const uniqueNames = [...new Set(googlePosts.map((p) => p.name))];
      const existingPostIds =
        uniqueNames.length > 0
          ? await loadExistingPostIds(uniqueNames)
          : new Map<string, string>();

      for (const googlePost of googlePosts) {
        const existingPostId = existingPostIds.get(googlePost.name);

        // Map Google state to our state
        const mapState = (
          googleState: string,
        ): "LIVE" | "SCHEDULED" | "EXPIRED" | "REJECTED" | "PROCESSING" => {
          switch (googleState) {
            case "LIVE":
              return "LIVE";
            case "REJECTED":
              return "REJECTED";
            case "PROCESSING":
              return "PROCESSING";
            default:
              return "LIVE";
          }
        };

        // Map topic type
        const mapTopicType = (
          type: string,
        ): "STANDARD" | "EVENT" | "OFFER" | "ALERT" => {
          switch (type) {
            case "EVENT":
              return "EVENT";
            case "OFFER":
              return "OFFER";
            case "ALERT":
              return "ALERT";
            default:
              return "STANDARD";
          }
        };

        // Build media items array - Google response uses 'googleUrl' not 'sourceUrl'
        const mediaItems =
          (Array.isArray(googlePost.media)
            ? googlePost.media
                .map(
                  (m: {
                    googleUrl?: string;
                    sourceUrl?: string;
                    mediaFormat?: string;
                  }) => ({
                    googleUrl:
                      (m.googleUrl ?? "") !== ""
                        ? (m.googleUrl ?? "")
                        : (m.sourceUrl ?? "") !== ""
                          ? (m.sourceUrl ?? "")
                          : "",
                    mediaFormat:
                      (m.mediaFormat ?? "") !== ""
                        ? (m.mediaFormat ?? "")
                        : "PHOTO",
                  }),
                )
                .filter((m) => (m.googleUrl ?? "") !== "")
            : []) ?? [];

        // Helper to convert GoogleDate object to string (YYYY-MM-DD)
        const googleDateToString = (
          gd:
            | { year?: number; month?: number; day?: number }
            | undefined
            | null,
        ): string | undefined => {
          if (
            gd === null ||
            gd === undefined ||
            gd.year === undefined ||
            gd.month === undefined ||
            gd.day === undefined
          ) {
            return undefined;
          }
          return `${gd.year}-${String(gd.month).padStart(2, "0")}-${String(gd.day).padStart(2, "0")}`;
        };

        // Helper to convert GoogleTime object to string (HH:MM)
        const googleTimeToString = (
          gt: { hours?: number; minutes?: number } | undefined | null,
        ): string | undefined => {
          // hours can be 0 (midnight), so check for undefined explicitly
          if (gt === null || gt === undefined || gt.hours === undefined) {
            return undefined;
          }
          const hours = String(gt.hours).padStart(2, "0");
          const minutes = String(gt.minutes ?? 0).padStart(2, "0");
          return `${hours}:${minutes}`;
        };

        // Transform event data ONLY for EVENT type posts
        const transformedEvent =
          googlePost.topicType === "EVENT" &&
          googlePost.event !== null &&
          googlePost.event !== undefined
            ? {
                title: googlePost.event.title,
                schedule: {
                  startDate:
                    (googleDateToString(googlePost.event.schedule?.startDate) ??
                      "") !== ""
                      ? (googleDateToString(
                          googlePost.event.schedule?.startDate,
                        ) ?? "")
                      : "",
                  startTime: googleTimeToString(
                    googlePost.event.schedule?.startTime,
                  ),
                  endDate: googleDateToString(
                    googlePost.event.schedule?.endDate,
                  ),
                  endTime: googleTimeToString(
                    googlePost.event.schedule?.endTime,
                  ),
                },
              }
            : null;

        // Transform offer data ONLY for OFFER type posts
        const transformedOffer =
          googlePost.topicType === "OFFER" &&
          googlePost.offer !== null &&
          googlePost.offer !== undefined
            ? {
                couponCode:
                  (googlePost.offer.couponCode ?? "") !== ""
                    ? (googlePost.offer.couponCode ?? undefined)
                    : undefined,
                redeemOnlineUrl:
                  (googlePost.offer.redeemOnlineUrl ?? "") !== ""
                    ? (googlePost.offer.redeemOnlineUrl ?? undefined)
                    : undefined,
                termsConditions:
                  (googlePost.offer.termsConditions ?? "") !== ""
                    ? (googlePost.offer.termsConditions ?? undefined)
                    : undefined,
              }
            : null;

        const postData = {
          locationId,
          googlePostId: googlePost.name,
          summary:
            (googlePost.summary ?? "") !== "" ? (googlePost.summary ?? "") : "",
          topicType: mapTopicType(googlePost.topicType),
          state: mapState(googlePost.state),
          searchUrl: googlePost.searchUrl ?? null,
          callToAction: googlePost.callToAction ?? null,
          event: transformedEvent,
          offer: transformedOffer,
          mediaItems: mediaItems.length > 0 ? mediaItems : null,
          publishedAt:
            googlePost.createTime !== null &&
            googlePost.createTime !== undefined &&
            googlePost.createTime !== ""
              ? new Date(googlePost.createTime)
              : null,
          updatedAt: new Date(),
        };

        if (existingPostId !== undefined) {
          // Update existing post
          await db
            .update(posts)
            .set(postData)
            .where(eq(posts.id, existingPostId));
          updated++;
        } else {
          // Create new post
          const [inserted] = await db
            .insert(posts)
            .values({
              ...postData,
              createdAt: googlePost.createTime
                ? new Date(googlePost.createTime)
                : new Date(),
            })
            .onConflictDoUpdate({
              target: posts.googlePostId,
              set: postData,
            })
            .returning({ id: posts.id });
          // A repeated name later in this page must update, not re-insert
          if (inserted !== undefined) {
            existingPostIds.set(googlePost.name, inserted.id);
          }
          created++;
        }
      }

      return { created, updated, skipped, total: googlePosts.length };
    });

    // Step 5: Delete stale posts no longer on Google
    const deletedCount = await step.run("delete-stale-posts", async () => {
      const localPosts = await db
        .select({ id: posts.id, googlePostId: posts.googlePostId })
        .from(posts)
        .where(
          and(
            eq(posts.locationId, locationId),
            // Skip posts published while this sync was running; they are
            // missing from the Google list fetched earlier.
            lt(posts.updatedAt, new Date(Date.now() - 10 * 60 * 1000)),
          ),
        );

      const googlePostNames = googlePosts.map((p) => p.name);
      const staleIds = findStalePostIds({
        localPosts,
        googlePostNames,
        fetchComplete,
      });

      if (staleIds.length > 0) {
        await db.delete(posts).where(inArray(posts.id, staleIds));
      }

      return staleIds.length;
    });

    // Step 6: Update location sync status to success
    await step.run("update-sync-status", async () => {
      await db
        .update(locations)
        .set({
          lastSyncStatus: "success",
          lastSyncError: null,
          updatedAt: new Date(),
        })
        .where(eq(locations.id, locationId));
    });

    return {
      success: true,
      locationId,
      ...syncResult,
      deleted: deletedCount,
    };
  },
);
