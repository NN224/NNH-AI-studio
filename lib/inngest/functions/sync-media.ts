// lib/inngest/functions/sync-media.ts
import { eq } from "drizzle-orm";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { locations, googleAccounts } from "@/lib/db/schema";
import { fetchLocationMedia, buildResourceName } from "@/lib/google/api-client";
import { getValidAccessToken } from "../utils/auth";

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
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (location.length === 0) {
        throw new Error(`Location not found: ${locationId}`);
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
        throw new Error(`Account not found: ${accountId}`);
      }

      if (account[0].status !== "connected") {
        throw new Error(`Account is not connected: ${accountId}`);
      }

      return { location: location[0], account: account[0] };
    });

    // Step 2: Get valid access token
    const accessToken = await step.run("get-valid-token", async () => {
      const accountWithDate = {
        ...data.account,
        tokenExpiresAt: data.account.tokenExpiresAt
          ? new Date(data.account.tokenExpiresAt)
          : null,
      };

      const token = await getValidAccessToken(accountWithDate);

      if (!token) {
        // Mark account as expired
        await db
          .update(googleAccounts)
          .set({ status: "expired", updatedAt: new Date() })
          .where(eq(googleAccounts.id, accountId));

        throw new Error(`Failed to get valid token for account: ${accountId}`);
      }

      return token;
    });

    // Step 3: Fetch media from Google
    const media = await step.run("fetch-from-google", async () => {
      // Build full resource name: accounts/{accountId}/locations/{locationId}
      const googleAccountId = data.account.googleAccountId;
      const googleLocationId = data.location.googleLocationId;

      if (!googleAccountId || !googleLocationId) {
        throw new Error("Missing Google Account ID or Location ID");
      }

      const resourceName = buildResourceName(googleAccountId, googleLocationId);

      logger.info(`Fetching media for resource: ${resourceName}`);

      return await fetchLocationMedia(resourceName, accessToken);
    });

    // Step 4: Update database with media URLs
    const updateResult = await step.run("update-db", async () => {
      const hasMedia = media.logoUrl || media.coverUrl;

      if (!hasMedia) {
        logger.info(`No media found for location ${locationId}`);
        return { updated: false };
      }

      await db
        .update(locations)
        .set({
          logoUrl: media.logoUrl,
          coverUrl: media.coverUrl,
          updatedAt: new Date(),
        })
        .where(eq(locations.id, locationId));

      logger.info(
        `Updated media for location ${locationId}: logo=${!!media.logoUrl}, cover=${!!media.coverUrl}`
      );

      return {
        updated: true,
        logoUrl: media.logoUrl,
        coverUrl: media.coverUrl,
      };
    });

    // Step 5: Add small delay to avoid hammering the API
    await step.sleep("rate-limit-cooldown", "500ms");

    logger.info(
      `✅ Media sync complete for location ${locationId}: ${media.mediaItems.length} items found`
    );

    return {
      success: true,
      locationId,
      locationName: data.location.locationName,
      mediaFound: media.mediaItems.length,
      logoUrl: media.logoUrl,
      coverUrl: media.coverUrl,
      updated: updateResult.updated,
    };
  }
);
