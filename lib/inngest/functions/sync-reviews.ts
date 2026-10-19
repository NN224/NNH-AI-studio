// lib/inngest/functions/sync-reviews.ts
import { eq, sql, and, inArray, notInArray } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import {
  createMyBusinessClient,
  GoogleApiError,
  isGoogleApiError,
} from "@/lib/google/api-client";
import { getValidAccessToken } from "../utils/auth";
import {
  LAST_FULL_SYNC_KEY,
  hasReviewChanged,
  isFullSyncDue,
  readLastFullSync,
} from "../utils/review-sync-mode";

const MAX_PAGES = 50;
const SLEEP_DURATION_MS = 2000;

interface ReviewsSyncPageResult {
  /** Reviews seen on the page (written or unchanged). */
  syncedCount: number;
  /** Rows actually inserted or updated. */
  writtenCount: number;
  pageHadChanges: boolean;
  avgRating: number | null;
  totalCount: number | null;
  fetchedGoogleReviewIds: string[];
  reviewIds: string[];
  newReviewIds: string[];
  nextPageToken?: string;
}

// ============================================================================
// Dead Letter Handler for Review Sync
// ============================================================================

/**
 * Handles permanent review sync failures for a specific location.
 */
async function handleReviewSyncFailure(
  locationId: string,
  error: Error,
  logger: {
    error: (msg: string, data?: unknown) => void;
    info: (msg: string) => void;
  },
): Promise<void> {
  logger.error(
    `🚨 [Dead Letter] Review sync failed permanently for location: ${locationId}`,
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
        lastSyncError: `Review sync: ${error.message}`.substring(0, 500),
        updatedAt: new Date(),
      })
      .where(eq(locations.id, locationId));

    logger.info(`[Dead Letter] Reset sync state for location ${locationId}`);
  } catch (dbError) {
    logger.error(`[Dead Letter] Failed to reset review sync state: ${dbError}`);
  }
}

/**
 * Convert Google star rating string to number
 */
function parseStarRating(rating: string | null | undefined): number {
  const ratingMap: Record<string, number> = {
    ONE: 1,
    TWO: 2,
    THREE: 3,
    FOUR: 4,
    FIVE: 5,
    STAR_RATING_UNSPECIFIED: 0,
  };
  return ratingMap[rating ?? ""] ?? 0;
}

/**
 * Location-Level Review Sync Function
 *
 * Triggered by: `app/sync.location_reviews`
 * Processes: Single Location
 * Fan-out: None (leaf node in the architecture)
 *
 * Concurrency: Limited to 1 run per locationId
 * Rate Limiting: Strict key-based rate limiting per location
 *
 * Sync Modes (decided in the `decide-sync-mode` step):
 * - full: runs when `event.data.fullSync === true`, when no full pass is
 *   recorded, or when the last one (`locations.metadata.lastFullReviewSyncAt`)
 *   is older than 20 hours. Pages through every review (up to MAX_PAGES),
 *   removes stale reviews, then records the new full-sync time.
 * - incremental: every other run. Google returns reviews newest first, so
 *   paging stops at the first page with nothing new or changed. Stale cleanup
 *   is skipped because not every page was read.
 * In both modes only new or changed reviews are written; unchanged rows are
 * left alone.
 *
 * Architecture Flow:
 * 1. Fetch location and account details, decide full vs incremental
 * 2. Get valid access token
 * 3. Fetch reviews from Google My Business API
 * 4. Upsert new or changed reviews to database
 * 5. Update location statistics
 *
 * Error Handling:
 * - Individual location failures don't affect other locations
 * - Automatic retries with exponential backoff
 * - Rate limit protection with step.sleep
 */
export const syncReviews = inngest.createFunction(
  {
    id: "sync-reviews",
    name: "Sync Reviews for Single Location",
    retries: 3,
    concurrency: [
      {
        // Strict: Only 1 concurrent run per location
        limit: 1,
        key: "event.data.locationId",
      },
    ],
    rateLimit: {
      // Global rate limit: Max 10 review syncs per minute
      limit: 10,
      period: "1m",
      key: "event.data.accountId", // Rate limit per account
    },
    onFailure: async ({ event, error, logger }) => {
      // Dead Letter Handler - called after all retries are exhausted
      const locationId = event.data.event.data.locationId;
      await handleReviewSyncFailure(locationId, error, logger);
    },
  },
  { event: "app/sync.location_reviews" },
  async ({ event, step, logger }) => {
    const { locationId, accountId } = event.data;

    logger.info(`Starting review sync for location: ${locationId}`);

    // Step 1: Fetch location details (including settings)
    const location = await step.run("fetch-location-details", async () => {
      const result = await db
        .select({
          id: locations.id,
          googleLocationId: locations.googleLocationId,
          locationName: locations.locationName,
          accountId: locations.accountId,
          settings: locations.settings,
          autonomousEnabled: locations.autonomousEnabled,
          metadata: locations.metadata,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (result.length === 0) {
        throw new Error(`Location not found: ${locationId}`);
      }

      return result[0];
    });

    // Step 1b: Decide between a full pass and an incremental run
    const syncMode = await step.run("decide-sync-mode", () => {
      const lastFullSync = readLastFullSync(location.metadata);
      const fullSyncRequested = event.data.fullSync === true;
      return {
        fullSync: isFullSyncDue(fullSyncRequested, lastFullSync, Date.now()),
        lastFullReviewSyncAt: lastFullSync?.toISOString() ?? null,
      };
    });
    const fullSync = syncMode.fullSync;
    logger.info(
      `Review sync mode for location ${locationId}: ${fullSync ? "full" : "incremental"} (last full sync: ${syncMode.lastFullReviewSyncAt ?? "never"})`,
    );

    // Step 2: Fetch account details
    const account = await step.run("fetch-account-details", async () => {
      const result = await db
        .select({
          id: googleAccounts.id,
          googleAccountId: googleAccounts.googleAccountId,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
          status: googleAccounts.status,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.id, accountId))
        .limit(1);

      if (result.length === 0) {
        throw new Error(`Account not found: ${accountId}`);
      }

      if (result[0].status !== "connected") {
        throw new Error(`Account is not connected: ${accountId}`);
      }

      return result[0];
    });

    // Step 3: Mark location as syncing
    await step.run("mark-location-syncing", async () => {
      await db
        .update(locations)
        .set({
          isSyncing: true,
          lastSyncStatus: "in_progress",
          // updatedAt lets checkSyncStatus ignore flags left behind by a lost run.
          updatedAt: new Date(),
        })
        .where(eq(locations.id, locationId));
    });

    // Step 4: Fetch and upsert reviews (page-by-page)
    const syncResult = {
      syncedCount: 0,
      writtenCount: 0,
      avgRating: null as number | null,
      totalCount: null as number | null,
      reviewIds: [] as string[],
      newReviewIds: [] as string[],
      fetchedGoogleReviewIds: [] as string[],
      deletedStaleCount: 0,
    };
    let completedFullSync = true;
    let pagesFetched = 0;
    try {
      let pageToken: string | undefined;
      let currentPage = 0;

      do {
        currentPage += 1;

        if (currentPage > MAX_PAGES) {
          completedFullSync = false;
          logger.warn(
            `Reached max page limit (${MAX_PAGES}) for location ${locationId}. Stopping pagination early.`,
          );
          break;
        }

        const currentPageToken = pageToken;

        const pageResult = (await step.run(
          `fetch-and-upsert-reviews-page-${currentPage}`,
          async () => {
            const accountForToken = await db
              .select({
                id: googleAccounts.id,
                accessToken: googleAccounts.accessToken,
                refreshToken: googleAccounts.refreshToken,
                tokenExpiresAt: googleAccounts.tokenExpiresAt,
              })
              .from(googleAccounts)
              .where(eq(googleAccounts.id, accountId))
              .limit(1);

            if (accountForToken.length === 0) {
              throw new Error(`Account not found: ${accountId}`);
            }

            const accountWithDate = {
              ...accountForToken[0],
              tokenExpiresAt: accountForToken[0].tokenExpiresAt
                ? new Date(accountForToken[0].tokenExpiresAt)
                : null,
            };

            const accessToken = await getValidAccessToken(accountWithDate);

            if (
              accessToken === null ||
              accessToken === undefined ||
              (typeof accessToken === "string" && accessToken === "")
            ) {
              throw new NonRetriableError(
                `Could not get a valid Google token for account ${accountId}; status left unchanged, next sync will retry`,
              );
            }

            const mybusiness = createMyBusinessClient(accessToken);

            // Build valid parent resource name with accounts prefix
            let accountName = account.googleAccountId as string;
            if (
              (accountName ?? "") !== "" &&
              accountName.startsWith("accounts/") !== true
            ) {
              accountName = `accounts/${accountName}`;
            }
            const validParent = `${accountName}/${location.googleLocationId}`;

            try {
              const response = await mybusiness.accounts.locations.reviews.list(
                {
                  parent: validParent,
                  pageSize: 50,
                  pageToken: currentPageToken,
                },
              );

              const data = response.data;
              const fetchedReviews = data.reviews ?? [];
              const nextPageToken = data.nextPageToken ?? undefined;

              // ========================================
              // PERFORMANCE FIX: Batch Processing
              // ========================================
              // Step 1: Read only the stored rows for the reviews on this page,
              // so a location's reviews are never re-read once per page.
              const pageGoogleReviewIds = fetchedReviews
                .map((review) => review.reviewId)
                .filter(
                  (id): id is string => typeof id === "string" && id !== "",
                );

              // inArray must not receive an empty array.
              const existingReviews =
                pageGoogleReviewIds.length === 0
                  ? []
                  : await db
                      .select({
                        id: reviews.id,
                        googleReviewId: reviews.googleReviewId,
                        reply: reviews.reply,
                        isReplied: reviews.isReplied,
                        comment: reviews.comment,
                        starRating: reviews.starRating,
                      })
                      .from(reviews)
                      .where(
                        and(
                          eq(reviews.locationId, location.id),
                          inArray(reviews.googleReviewId, pageGoogleReviewIds),
                        ),
                      );

              // Create a map for O(1) lookup
              const existingReviewsMap = new Map(
                existingReviews.map((r) => [r.googleReviewId, r]),
              );

              // Step 2: Build rows for every review on the page
              const pageRows = fetchedReviews
                .filter((review) => Boolean(review.reviewId))
                .map((review) => {
                  const googleReviewId = review.reviewId!;
                  const starRating = parseStarRating(review.starRating);
                  const reviewDate =
                    review.createTime !== null &&
                    review.createTime !== undefined &&
                    review.createTime !== ""
                      ? new Date(review.createTime)
                      : new Date();

                  const existingReview = existingReviewsMap.get(googleReviewId);
                  const googleReply = review.reviewReply?.comment ?? null;

                  // For existing reviews: preserve local reply/isReplied if Google hasn't propagated
                  let finalReply = googleReply;
                  let finalIsReplied = Boolean(googleReply);

                  if (existingReview !== null && existingReview !== undefined) {
                    const localReply = existingReview.reply;
                    const localIsReplied = existingReview.isReplied;
                    // Use Google's reply if exists, otherwise keep local (handles propagation delay)
                    finalReply =
                      (googleReply ?? "") !== ""
                        ? googleReply
                        : (localReply ?? "") !== ""
                          ? localReply
                          : null;
                    // Preserve isReplied if: Google has reply, OR local has reply, OR user manually marked as replied
                    finalIsReplied =
                      Boolean(googleReply) ||
                      Boolean(localReply) ||
                      Boolean(localIsReplied);
                  }

                  return {
                    locationId: location.id,
                    googleReviewId,
                    googleReviewName: review.name ?? null, // Store full resource name from Google
                    reviewerName: review.reviewer?.displayName ?? "Anonymous",
                    reviewerPhotoUrl: review.reviewer?.profilePhotoUrl ?? null,
                    starRating,
                    comment: review.comment ?? null,
                    reply: finalReply,
                    isReplied: finalIsReplied,
                    reviewDate,
                  };
                });

              // Only new or changed reviews are written; unchanged rows are
              // skipped so hourly runs don't rewrite every review.
              const reviewsToUpsert = pageRows.filter((row) => {
                const existing = existingReviewsMap.get(row.googleReviewId);
                // A full pass rewrites every row so reviewer name, photo and
                // date changes still land once a day.
                return (
                  fullSync ||
                  existing === undefined ||
                  hasReviewChanged(existing, row)
                );
              });
              const pageHadChanges = reviewsToUpsert.length > 0;

              // Unchanged reviews still count as seen on this page.
              const rowsToWrite = new Set(reviewsToUpsert);
              const processedReviewIds: string[] = pageRows
                .filter((row) => !rowsToWrite.has(row))
                .map((row) => existingReviewsMap.get(row.googleReviewId)?.id)
                .filter((id): id is string => typeof id === "string");
              const newReviewIds: string[] = [];
              let writtenCount = 0;

              // Step 3: Bulk upsert in ONE database roundtrip
              if (reviewsToUpsert.length > 0) {
                const upsertedReviews = await db
                  .insert(reviews)
                  .values(reviewsToUpsert)
                  .onConflictDoUpdate({
                    target: reviews.googleReviewId,
                    set: {
                      googleReviewName: sql`EXCLUDED.google_review_name`, // Update full name on conflict
                      reviewerName: sql`EXCLUDED.reviewer_name`,
                      reviewerPhotoUrl: sql`EXCLUDED.reviewer_photo_url`,
                      starRating: sql`EXCLUDED.star_rating`,
                      comment: sql`EXCLUDED.comment`,
                      reply: sql`EXCLUDED.reply`,
                      isReplied: sql`EXCLUDED.is_replied`,
                      reviewDate: sql`EXCLUDED.review_date`,
                    },
                  })
                  .returning({
                    id: reviews.id,
                    googleReviewId: reviews.googleReviewId,
                    createdAt: reviews.createdAt,
                  });

                // Step 4: Identify newly created reviews (for autonomous agent)
                for (const upserted of upsertedReviews) {
                  processedReviewIds.push(upserted.id);

                  // Check if this is a newly inserted review
                  const isNewReview = !existingReviewsMap.has(
                    upserted.googleReviewId,
                  );

                  if (isNewReview) {
                    newReviewIds.push(upserted.id);
                  }
                }

                writtenCount += upsertedReviews.length;
              }

              // ========================================
              // AUTONOMOUS AGENT: Dispatch new review events
              // ========================================
              // For locations with autonomous mode enabled, trigger the autonomous agent
              // This will use the new autonomousSettings instead of the old settings.autoReply
              if (newReviewIds.length > 0 && location.autonomousEnabled) {
                const newReviewsForAutonomous = await db
                  .select({
                    id: reviews.id,
                    reviewerName: reviews.reviewerName,
                    starRating: reviews.starRating,
                    comment: reviews.comment,
                  })
                  .from(reviews)
                  .where(
                    and(
                      eq(reviews.locationId, location.id),
                      inArray(reviews.id, newReviewIds),
                    ),
                  );

                // Dispatch events for each new review to trigger autonomous agent
                if (newReviewsForAutonomous.length > 0) {
                  const reviewEvents = newReviewsForAutonomous.map(
                    (review) => ({
                      name: "app/review.created" as const,
                      data: {
                        reviewId: review.id,
                        locationId: location.id,
                        starRating: review.starRating ?? 0,
                        reviewerName: review.reviewerName || "Anonymous",
                        comment: review.comment,
                      },
                    }),
                  );

                  // inngest.send, not step.sendEvent: step tools cannot be
                  // nested inside this step.run. Event ids dedupe retries.
                  await inngest.send(
                    reviewEvents.map((e) => ({
                      ...e,
                      id: `review-created-${e.data.reviewId}`,
                    })),
                  );
                  logger.info(
                    `Dispatched ${reviewEvents.length} new review events to autonomous agent for location ${locationId}`,
                  );
                }
              }

              // Send notification event for new reviews (independent of autonomousEnabled)
              if (newReviewIds.length > 0) {
                await inngest.send({
                  name: "app/reviews.notify",
                  id: `reviews-notify-${newReviewIds[0]}`,
                  data: {
                    locationId: location.id,
                    reviewIds: newReviewIds,
                  },
                });
                logger.info(
                  `Dispatched review notification event for ${newReviewIds.length} new reviews for location ${locationId}`,
                );
              }

              return {
                syncedCount: processedReviewIds.length,
                writtenCount,
                pageHadChanges,
                avgRating: data.averageRating ?? null,
                totalCount: data.totalReviewCount ?? null,
                fetchedGoogleReviewIds: pageRows.map(
                  (review) => review.googleReviewId,
                ),
                reviewIds: processedReviewIds,
                newReviewIds,
                nextPageToken,
              };
            } catch (error) {
              // Handle GoogleApiError with intelligent retry logic
              if (isGoogleApiError(error)) {
                const apiError = error as GoogleApiError;

                // Log structured error info
                logger.error(`Google API error for location ${locationId}:`, {
                  status: apiError.status,
                  code: apiError.code,
                  message: apiError.message,
                  isRetryable: apiError.isRetryable,
                  retryAfterMs: apiError.retryAfterMs,
                });

                // Rate limit / quota errors - retryable
                if (
                  apiError.code === "RATE_LIMITED" ||
                  apiError.code === "QUOTA_EXCEEDED"
                ) {
                  logger.warn(
                    `Rate limit hit for location ${locationId}, will retry after backoff`,
                  );
                  // Throw to let Inngest retry with exponential backoff
                  throw apiError;
                }

                // Auth errors - non-retryable
                if (
                  apiError.code === "UNAUTHORIZED" ||
                  apiError.code === "FORBIDDEN"
                ) {
                  logger.error(
                    `Auth error for location ${locationId}; account status left unchanged`,
                  );

                  throw new NonRetriableError(
                    `Google rejected the request (${apiError.code}) for account ${accountId}; status left unchanged, the next token refresh decides`,
                  );
                }

                // Server errors (5xx) - retryable
                if (
                  apiError.code === "SERVER_ERROR" ||
                  apiError.code === "NETWORK_ERROR"
                ) {
                  logger.warn(
                    `Server/network error for location ${locationId}, will retry`,
                  );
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

              // Non-GoogleApiError - log and rethrow
              logger.error(`Error fetching reviews: ${error}`);
              throw error;
            }
          },
        )) as ReviewsSyncPageResult;

        pagesFetched += 1;
        syncResult.syncedCount += pageResult.syncedCount;
        syncResult.writtenCount += pageResult.writtenCount;
        if (syncResult.avgRating === null && pageResult.avgRating !== null) {
          syncResult.avgRating = pageResult.avgRating;
        }
        if (syncResult.totalCount === null && pageResult.totalCount !== null) {
          syncResult.totalCount = pageResult.totalCount;
        }
        syncResult.reviewIds.push(...pageResult.reviewIds);
        syncResult.newReviewIds.push(...pageResult.newReviewIds);
        syncResult.fetchedGoogleReviewIds.push(
          ...pageResult.fetchedGoogleReviewIds,
        );
        pageToken = pageResult.nextPageToken;

        if (!fullSync && !pageResult.pageHadChanges) {
          // Later pages were not read, so stale cleanup must not run.
          completedFullSync = false;
          logger.info(
            `Incremental sync: page ${currentPage} had no changes for location ${locationId}, stopping`,
          );
          break;
        }

        if ((pageToken ?? "") !== "" && currentPage < MAX_PAGES) {
          await step.sleep(
            `rate-limit-between-pages-${currentPage}`,
            `${SLEEP_DURATION_MS}ms`,
          );
        }
      } while (
        pageToken !== null &&
        pageToken !== undefined &&
        pageToken !== ""
      );

      logger.info(
        `Checked ${syncResult.syncedCount} reviews (wrote ${syncResult.writtenCount}) across ${pagesFetched} page(s) for location ${locationId}`,
      );

      if (completedFullSync) {
        syncResult.deletedStaleCount = await step.run(
          "remove-stale-google-reviews",
          async () => {
            const fetchedGoogleReviewIds = Array.from(
              new Set(syncResult.fetchedGoogleReviewIds),
            );

            const staleReviewRows =
              fetchedGoogleReviewIds.length > 0
                ? await db
                    .select({ id: reviews.id })
                    .from(reviews)
                    .where(
                      and(
                        eq(reviews.locationId, location.id),
                        notInArray(
                          reviews.googleReviewId,
                          fetchedGoogleReviewIds,
                        ),
                      ),
                    )
                : await db
                    .select({ id: reviews.id })
                    .from(reviews)
                    .where(eq(reviews.locationId, location.id));

            if (staleReviewRows.length === 0) {
              return 0;
            }

            const deletedReviews = await db
              .delete(reviews)
              .where(
                inArray(
                  reviews.id,
                  staleReviewRows.map((review) => review.id),
                ),
              )
              .returning({ id: reviews.id });

            return deletedReviews.length;
          },
        );

        if (syncResult.deletedStaleCount > 0) {
          logger.info(
            `Removed ${syncResult.deletedStaleCount} stale reviews for location ${locationId}`,
          );
        }
      } else {
        logger.warn(
          `Skipped stale review cleanup for location ${locationId} because sync did not complete all pages`,
        );
      }
    } catch (error) {
      // Reset syncing flag on error
      await step.run("reset-syncing-flag-error", async () => {
        await db
          .update(locations)
          .set({ isSyncing: false })
          .where(eq(locations.id, locationId));
      });

      throw error;
    }

    // Step 5: Dispatch AI analysis event (background processing)
    // Uses the batch analyzer to detect patterns and populate review_patterns table.
    // Only reviews created in this sync are analyzed; existing ones already were.
    if (syncResult.newReviewIds.length > 0) {
      await step.sendEvent("dispatch-review-analysis", [
        {
          name: "app/review.batch_analyze",
          data: {
            locationId,
            reviewIds: syncResult.newReviewIds,
          },
        },
      ]);

      logger.info(
        `Dispatched review analysis event for ${syncResult.newReviewIds.length} new reviews`,
      );
    }

    // Step 5b: Backfill embeddings for anything still missing one.
    // Semantic search, clustering and duplicate detection all read
    // reviews.embedding; nothing else writes it automatically.
    await step.sendEvent("dispatch-review-embeddings", [
      {
        name: "app/embeddings.generate_reviews",
        data: { locationId },
      },
    ]);

    // Step 6: Update location stats and reset syncing flag
    const recordFullSync = fullSync && completedFullSync;
    await step.run("update-location-stats", async () => {
      // Merge into existing metadata so other keys are preserved.
      // Merged in SQL so a concurrent metadata write by another job is kept.
      const fullSyncPatch = JSON.stringify({
        [LAST_FULL_SYNC_KEY]: new Date().toISOString(),
      });
      const metadataUpdate = recordFullSync
        ? {
            metadata: sql`COALESCE(${locations.metadata}, '{}'::jsonb) || ${fullSyncPatch}::jsonb`,
          }
        : {};
      // Incremental runs see one page, so they must not shrink the stored total.
      const totalUpdate =
        syncResult.totalCount !== null || fullSync
          ? {
              totalReviewCount: syncResult.totalCount ?? syncResult.syncedCount,
            }
          : {};
      await db
        .update(locations)
        .set({
          averageRating: syncResult.avgRating?.toString() ?? null,
          ...totalUpdate,
          lastSyncAt: new Date(),
          isSyncing: false,
          lastSyncStatus: "success",
          lastSyncError: null,
          ...metadataUpdate,
        })
        .where(eq(locations.id, locationId));
    });

    // Step 7: Add small delay to avoid hammering the API
    await step.sleep("rate-limit-cooldown", "1s");

    logger.info(
      `Successfully synced ${syncResult.syncedCount} reviews (${syncResult.writtenCount} written, ${fullSync ? "full" : "incremental"}, ${pagesFetched} page(s)) for location ${locationId}, removed ${syncResult.deletedStaleCount} stale reviews, dispatched analysis for ${syncResult.newReviewIds.length} new reviews`,
    );

    return {
      success: true,
      message: `Synced ${syncResult.syncedCount} review(s), removed ${syncResult.deletedStaleCount} stale review(s), analysis dispatched for ${syncResult.newReviewIds.length} new review(s)`,
      reviewsSynced: syncResult.syncedCount,
      reviewsWritten: syncResult.writtenCount,
      mode: fullSync ? ("full" as const) : ("incremental" as const),
      pagesFetched,
      staleReviewsRemoved: syncResult.deletedStaleCount,
      analysisDispatched: syncResult.newReviewIds.length,
      location: {
        id: location.id,
        name: location.locationName,
        averageRating: syncResult.avgRating,
        totalReviewCount: syncResult.totalCount,
      },
    };
  },
);
