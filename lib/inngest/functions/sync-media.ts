// lib/inngest/functions/sync-media.ts
import { eq, and, inArray, sql } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import {
  locations,
  googleAccounts,
  media as mediaTable,
} from "@/lib/db/schema";
import {
  fetchLocationMedia,
  buildResourceName,
  type MediaItem,
} from "@/lib/google/api-client";
import { findOrphanedMediaIds } from "@/lib/media/orphaned-media";
import { getValidAccessToken } from "../utils/auth";
import {
  uploadLogoToStorage,
  uploadCoverToStorage,
} from "@/lib/supabase/media-storage";

// ============================================================================
// Dead Letter Handler for Media Sync
// ============================================================================

/**
 * Handles permanent media sync failures for a specific location.
 */
async function handleMediaSyncFailure(
  locationId: string,
  error: Error,
  logger: {
    error: (msg: string, data?: unknown) => void;
    info: (msg: string) => void;
  },
): Promise<void> {
  logger.error(
    `🚨 [Dead Letter] Media sync failed permanently for location: ${locationId}`,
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
        lastSyncError: `Media sync: ${error.message}`.substring(0, 500),
        updatedAt: new Date(),
      })
      .where(eq(locations.id, locationId));

    logger.info(`[Dead Letter] Reset sync state for location ${locationId}`);
  } catch (dbError) {
    logger.error(`[Dead Letter] Failed to reset media sync state: ${dbError}`);
  }
}

/**
 * Location Media Sync Function
 *
 * Triggered by: `app/sync.location_media`
 * Processes: Single Location's media (logo, cover photo)
 *
 * Concurrency: Limited to 2 runs per account (Google is strict with media API)
 * Rate Limiting: Key-based rate limiting per account
 *
 * Architecture Flow:
 * 1. Fetch location and account details
 * 2. Get valid access token
 * 3. Fetch media from Google My Business API
 * 4. Update database with logo and cover URLs
 */
export const syncLocationMedia = inngest.createFunction(
  {
    id: "sync-location-media",
    name: "Sync: Location Media",
    retries: 2,
    concurrency: [
      {
        // Google is strict with media API - limit concurrency
        limit: 2,
        key: "event.data.accountId",
      },
    ],
    rateLimit: {
      // Max 5 media syncs per minute per account
      limit: 5,
      period: "1m",
      key: "event.data.accountId",
    },
    onFailure: async ({ event, error, logger }) => {
      // Dead Letter Handler - called after all retries are exhausted
      const locationId = event.data.event.data.locationId;
      await handleMediaSyncFailure(locationId, error, logger);
    },
  },
  { event: "app/sync.location_media" },
  async ({ event, step, logger }) => {
    const { locationId, accountId } = event.data;

    logger.info(`Starting media sync for location: ${locationId}`);

    // Step 1: Fetch location and account details
    const data = await step.run("fetch-credentials", async () => {
      const location = await db
        .select({
          id: locations.id,
          googleLocationId: locations.googleLocationId,
          locationName: locations.locationName,
          accountId: locations.accountId,
          logoUrl: locations.logoUrl,
          coverUrl: locations.coverUrl,
          supabaseLogoUrl: locations.supabaseLogoUrl,
          supabaseCoverUrl: locations.supabaseCoverUrl,
          pausedAt: locations.pausedAt,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (location.length === 0) {
        throw new NonRetriableError(`Location not found: ${locationId}`);
      }

      const account = await db
        .select({
          id: googleAccounts.id,
          googleAccountId: googleAccounts.googleAccountId,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
          status: googleAccounts.status,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.id, location[0].accountId))
        .limit(1);

      if (account.length === 0) {
        throw new NonRetriableError(`Account not found: ${accountId}`);
      }

      if (account[0].status !== "connected") {
        throw new NonRetriableError(
          `Account is not connected: ${accountId}. User needs to reconnect their Google account.`,
        );
      }

      return { location: location[0], account: account[0] };
    });

    if (data.location.pausedAt !== null) {
      logger.info(`Location ${locationId} is paused; skipping media sync`);
      return { skipped: "paused" };
    }

    // Step 2: Mark sync as in progress
    await step.run("mark-sync-in-progress", async () => {
      await db
        .update(locations)
        .set({ lastSyncStatus: "in_progress" })
        .where(eq(locations.id, locationId));
    });

    // Step 2: Get valid access token
    const accessToken = await step.run("get-valid-token", async () => {
      const accountWithDate = {
        ...data.account,
        tokenExpiresAt:
          data.account.tokenExpiresAt !== null &&
          data.account.tokenExpiresAt !== undefined &&
          data.account.tokenExpiresAt !== ""
            ? new Date(data.account.tokenExpiresAt)
            : null,
      };

      const token = await getValidAccessToken(accountWithDate);

      if (
        token === null ||
        token === undefined ||
        (typeof token === "string" && token === "")
      ) {
        throw new NonRetriableError(
          `Could not get a valid Google token for account ${accountId}; status left unchanged, next sync will retry`,
        );
      }

      return token;
    });

    // Step 3: Fetch media from Google
    const mediaData = await step.run("fetch-from-google", async () => {
      // Build full resource name: accounts/{accountId}/locations/{locationId}
      const googleAccountId = data.account.googleAccountId;
      const googleLocationId = data.location.googleLocationId;

      if ((googleAccountId ?? "") === "" || (googleLocationId ?? "") === "") {
        throw new NonRetriableError(
          "Missing Google Account ID or Location ID. Location may not be fully synced.",
        );
      }

      const resourceName = buildResourceName(googleAccountId, googleLocationId);

      logger.info(`Fetching media for resource: ${resourceName}`);

      // Note: fetchLocationMedia handles errors gracefully and returns empty results
      // on failure, since media is optional. Auth errors are logged but not propagated.
      return await fetchLocationMedia(resourceName, accessToken);
    });

    // Step 4: Update database with media URLs and items (Google URLs first)
    const updateResult = await step.run("update-db", async () => {
      const hasLogoOrCover =
        (mediaData.logoUrl ?? "") !== "" || (mediaData.coverUrl ?? "") !== "";
      const hasMediaItems = mediaData.mediaItems.length > 0;

      // Update logo and cover URLs on the location (and always mark sync as success)
      await db
        .update(locations)
        .set({
          ...(hasLogoOrCover === true && {
            logoUrl: mediaData.logoUrl,
            coverUrl: mediaData.coverUrl,
          }),
          updatedAt: new Date(),
          lastSyncStatus: "success",
          lastSyncError: null,
        })
        .where(eq(locations.id, locationId));

      if (hasLogoOrCover === true) {
        logger.info(
          `Updated location ${locationId}: logo=${Boolean(mediaData.logoUrl)}, cover=${Boolean(mediaData.coverUrl)}`,
        );
      }

      // Select existing local media rows including createdAt for orphan grace period
      const existingMedia = await db
        .select({
          googleMediaId: mediaTable.googleMediaId,
          createdAt: mediaTable.createdAt,
        })
        .from(mediaTable)
        .where(eq(mediaTable.locationId, locationId));

      const existingIds = new Set(existingMedia.map((m) => m.googleMediaId));

      // Prepare all valid Google items for upsert (deduplicate within batch to prevent ON CONFLICT errors)
      const seenGoogleIds = new Set<string>();
      const mediaItemsToUpsert = mediaData.mediaItems
        .filter((item: MediaItem) => {
          const name = item.name ?? "";
          const hasUrl =
            (item.googleUrl ?? "") !== "" || (item.thumbnailUrl ?? "") !== "";
          if (name === "" || !hasUrl || seenGoogleIds.has(name)) {
            return false;
          }
          seenGoogleIds.add(name);
          return true;
        })
        .map((item: MediaItem) => ({
          locationId,
          googleMediaId: item.name!,
          googleUrl:
            (item.googleUrl ?? "") !== ""
              ? (item.googleUrl ?? "")
              : (item.thumbnailUrl ?? "") !== ""
                ? (item.thumbnailUrl ?? "")
                : "",
          category: item.locationAssociation?.category ?? null,
          mediaFormat:
            (item.mediaFormat ?? "") !== ""
              ? (item.mediaFormat ?? "")
              : "PHOTO",
          description: null,
          sourceUrl: null,
          updatedAt: new Date(),
        }));

      const newMediaIds: string[] = [];
      if (mediaItemsToUpsert.length > 0) {
        await db
          .insert(mediaTable)
          .values(mediaItemsToUpsert)
          .onConflictDoUpdate({
            target: mediaTable.googleMediaId,
            set: {
              googleUrl: sql`EXCLUDED.google_url`,
              category: sql`EXCLUDED.category`,
              mediaFormat: sql`EXCLUDED.media_format`,
              updatedAt: sql`EXCLUDED.updated_at`,
            },
          });

        const newItems = mediaItemsToUpsert.filter(
          (m) => !existingIds.has(m.googleMediaId),
        );
        newMediaIds.push(...newItems.map((m) => m.googleMediaId));
        logger.info(
          `Upserted ${mediaItemsToUpsert.length} media items (${newItems.length} new) for location ${locationId}`,
        );
      }

      // Safe orphan cleanup: runs even when Google returns 0 items, subject to guards in findOrphanedMediaIds
      const currentGoogleIds = mediaData.mediaItems
        .filter(
          (item: MediaItem) =>
            item.name !== null && item.name !== undefined && item.name !== "",
        )
        .map((item: MediaItem) => item.name as string);

      const orphanedIds = findOrphanedMediaIds({
        local: existingMedia,
        googleIds: currentGoogleIds,
        complete: mediaData.complete,
        now: new Date(),
      });

      if (orphanedIds.length > 0) {
        await db
          .delete(mediaTable)
          .where(
            and(
              eq(mediaTable.locationId, locationId),
              inArray(mediaTable.googleMediaId, orphanedIds),
            ),
          );
        logger.info(
          `Removed ${orphanedIds.length} orphaned media items from location ${locationId}`,
        );
      }

      return {
        updated: hasLogoOrCover || hasMediaItems,
        logoUrl: mediaData.logoUrl,
        coverUrl: mediaData.coverUrl,
        mediaItemsCount: mediaData.mediaItems.length,
        newMediaIds,
      };
    });

    // Step 5: Cache logo and cover in Supabase Storage (avoids Google CDN rate limits).
    // Uploads only when Google's URL changed since the last run or no cached copy
    // exists; otherwise the existing cached URL is reused.
    const supabaseUrls = await step.run("upload-to-supabase", async () => {
      // Values read in fetch-credentials, before update-db overwrote logoUrl/coverUrl.
      const location = data.location;
      const results = {
        logoUrl: null as string | null,
        coverUrl: null as string | null,
        mediaUploaded: 0,
      };

      const cachedLogoUrl = location.supabaseLogoUrl ?? "";
      const cachedCoverUrl = location.supabaseCoverUrl ?? "";

      // Upload logo if exists
      if (
        mediaData.logoUrl !== null &&
        mediaData.logoUrl !== undefined &&
        mediaData.logoUrl !== "" &&
        mediaData.logoUrl === location.logoUrl &&
        cachedLogoUrl !== ""
      ) {
        results.logoUrl = cachedLogoUrl;
        logger.info(
          `Logo unchanged for location ${locationId}, keeping cached copy`,
        );
      } else if (
        mediaData.logoUrl !== null &&
        mediaData.logoUrl !== undefined &&
        mediaData.logoUrl !== ""
      ) {
        logger.info(
          `Uploading logo to Supabase Storage for location ${locationId}`,
        );
        const logoResult = await uploadLogoToStorage(
          locationId,
          mediaData.logoUrl,
        );
        if (logoResult.success === true && (logoResult.url ?? "") !== "") {
          results.logoUrl = logoResult.url ?? null;
          logger.info(`Logo uploaded successfully: ${logoResult.url}`);
        } else {
          logger.error(`Failed to upload logo: ${logoResult.error}`);
        }
      }

      // Upload cover if exists
      if (
        mediaData.coverUrl !== null &&
        mediaData.coverUrl !== undefined &&
        mediaData.coverUrl !== "" &&
        mediaData.coverUrl === location.coverUrl &&
        cachedCoverUrl !== ""
      ) {
        results.coverUrl = cachedCoverUrl;
        logger.info(
          `Cover unchanged for location ${locationId}, keeping cached copy`,
        );
      } else if (
        mediaData.coverUrl !== null &&
        mediaData.coverUrl !== undefined &&
        mediaData.coverUrl !== ""
      ) {
        logger.info(
          `Uploading cover to Supabase Storage for location ${locationId}`,
        );
        const coverResult = await uploadCoverToStorage(
          locationId,
          mediaData.coverUrl,
        );
        if (coverResult.success === true && (coverResult.url ?? "") !== "") {
          results.coverUrl = coverResult.url ?? null;
          logger.info(`Cover uploaded successfully: ${coverResult.url}`);
        } else {
          logger.error(`Failed to upload cover: ${coverResult.error}`);
        }
      }

      // Gallery photos are no longer copied into Supabase Storage. Nothing
      // renders them since the Media tab was removed — the audit only needs
      // the metadata below (google_url and created_at) to answer "how long
      // since the last photo". Logo and cover are still cached, because the
      // profile and overview do render those.

      return results;
    });

    // Step 6: Update location with Supabase URLs for logo and cover
    const hasLogo = (supabaseUrls.logoUrl ?? "") !== "";
    const hasCover = (supabaseUrls.coverUrl ?? "") !== "";
    if (hasLogo || hasCover) {
      await step.run("update-supabase-urls", async () => {
        await db
          .update(locations)
          .set({
            ...(hasLogo && {
              supabaseLogoUrl: supabaseUrls.logoUrl ?? undefined,
            }),
            ...(hasCover && {
              supabaseCoverUrl: supabaseUrls.coverUrl ?? undefined,
            }),
            updatedAt: new Date(),
          })
          .where(eq(locations.id, locationId));

        logger.info(
          `Updated location ${locationId} with Supabase URLs: logo=${Boolean(supabaseUrls.logoUrl)}, cover=${Boolean(supabaseUrls.coverUrl)}`,
        );
      });
    }

    // Step 7: Cleanup orphaned files from Supabase Storage
    // Note: This is done asynchronously to not block the main flow

    // Step 8: Add small delay to avoid hammering the API
    await step.sleep("rate-limit-cooldown", "500ms");

    logger.info(
      `✅ Media sync complete for location ${locationId}: ${mediaData.mediaItems.length} items found`,
    );

    return {
      success: true,
      locationId,
      locationName: data.location.locationName,
      mediaFound: mediaData.mediaItems.length,
      logoUrl: mediaData.logoUrl,
      coverUrl: mediaData.coverUrl,
      supabaseLogoUrl: supabaseUrls.logoUrl,
      supabaseCoverUrl: supabaseUrls.coverUrl,
      mediaUploadedToSupabase: supabaseUrls.mediaUploaded,
      updated: updateResult.updated,
    };
  },
);
