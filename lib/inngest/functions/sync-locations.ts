// lib/inngest/functions/sync-locations.ts
import { eq } from "drizzle-orm";
import { google } from "googleapis";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { getValidAccessToken } from "../utils/auth";

// Types for Google My Business API responses
interface GoogleCategory {
  displayName?: string | null;
  name?: string | null; // e.g., "categories/gcid:night_club"
}

interface GoogleLocation {
  name?: string | null;
  storeCode?: string | null;
  title?: string | null;
  storefrontAddress?: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    postalCode?: string | null;
    regionCode?: string | null;
  } | null;
  categories?: {
    primaryCategory?: GoogleCategory | null;
    additionalCategories?: GoogleCategory[] | null;
  } | null;
  serviceArea?: {
    businessType?: string | null;
    places?: {
      placeInfos?: Array<{
        placeName?: string | null;
        placeId?: string | null;
      }> | null;
    } | null;
    regionCode?: string | null;
  } | null;
  primaryCategory?: GoogleCategory | null; // Legacy field
  latlng?: {
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  metadata?: {
    hasGoogleUpdated?: boolean | null;
  } | null;
}

interface ListLocationsResponse {
  locations?: GoogleLocation[];
  nextPageToken?: string | null;
}

/**
 * Account-Level Location Sync Function
 *
 * Triggered by: `app/sync.account_locations`
 * Processes: Single Google Account
 * Fan-out: Dispatches `app/sync.location_reviews` for each location found
 *
 * Concurrency: Limited to 2 runs per accountId to respect Google API quotas
 *
 * Architecture Flow:
 * 1. Fetch locations from Google My Business API for this account
 * 2. Upsert locations to database
 * 3. Fan-out: Dispatch review sync for each location
 */
type AccountRecord = {
  id: string;
  googleAccountId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: Date | null;
  status: "connected" | "disconnected" | "expired";
};

export const syncLocations = inngest.createFunction(
  {
    id: "sync-locations",
    name: "Sync Locations for Single Account",
    retries: 3,
    concurrency: [
      {
        // Limit to 2 concurrent runs per account (Google API quota protection)
        limit: 2,
        key: "event.data.accountId",
      },
    ],
  },
  { event: "app/sync.account_locations" },
  async ({ event, step, logger }) => {
    const { accountId } = event.data;

    logger.info(`Starting location sync for account: ${accountId}`);

    // Step 1: Fetch account details
    const account = await step.run("fetch-account-details", async () => {
      const result = await db
        .select({
          id: googleAccounts.id,
          googleAccountId: googleAccounts.googleAccountId,
          googleEmail: googleAccounts.googleEmail,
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

      const [record] = result;

      return {
        id: record.id,
        googleAccountId: record.googleAccountId,
        email: record.googleEmail,
        accessToken: record.accessToken,
        refreshToken: record.refreshToken,
        tokenExpiresAt: record.tokenExpiresAt,
        status: record.status,
      } as AccountRecord;
    }) as AccountRecord;

    // Step 2: Get valid access token
    const accessToken = await step.run("get-valid-token", async () => {
      const token = await getValidAccessToken(account);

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

    // Step 3: Fetch and upsert locations from Google API
    const syncedLocations = await step.run(
      "fetch-and-upsert-locations",
      async () => {
        // Initialize Google My Business API
        const oauth2Client = getOAuth2Client();
        oauth2Client.setCredentials({ access_token: accessToken });

        const mybusiness = google.mybusinessbusinessinformation({
          version: "v1",
          auth: oauth2Client,
        });

        const accountInfo = google.mybusinessaccountmanagement({
          version: "v1",
          auth: oauth2Client,
        });

        // Get the account name from Google
        let accountName: string;
        try {
          logger.info(`Fetching business accounts from Google for ${accountId}`);
          const accountsResponse = await accountInfo.accounts.list();
          const accounts = accountsResponse.data.accounts;

          logger.info(`Google accounts response: ${JSON.stringify(accounts)}`);

          if (!accounts || accounts.length === 0) {
            logger.warn(`No business accounts found for ${accountId}`);
            return [];
          }

          accountName = accounts[0].name ?? "";
          logger.info(`Using business account: ${accountName}`);
        } catch (error) {
          logger.error(
            `Failed to list business accounts for ${accountId}: ${error}`
          );
          throw new Error("Failed to retrieve Google Business account");
        }

        // Fetch all locations with pagination
        let pageToken: string | undefined;
        const allLocations: Array<{ id: string; googleLocationId: string }> =
          [];

        do {
          try {
            logger.info(`Fetching locations from ${accountName} (pageToken: ${pageToken || 'none'})`);
            
            const response = await mybusiness.accounts.locations.list({
              parent: accountName,
              pageSize: 100,
              pageToken,
              readMask:
                "name,storeCode,title,storefrontAddress,categories,serviceArea,latlng,metadata,phoneNumbers,websiteUri,regularHours,profile",
            });

            const data = response.data as ListLocationsResponse;
            const fetchedLocations = data.locations ?? [];
            pageToken = data.nextPageToken ?? undefined;

            logger.info(`Fetched ${fetchedLocations.length} locations from Google API (page ${pageToken ? 'has more' : 'final'})`);

            // Upsert each location
            for (const loc of fetchedLocations) {
              if (!loc.name) {
                logger.warn(`Skipping location without name: ${JSON.stringify(loc)}`);
                continue;
              }

              const googleLocationId = loc.name;
              
              logger.info(`Processing location: ${googleLocationId} (${loc.title})`);

              // Check if location exists
              const existing = await db
                .select({ id: locations.id })
                .from(locations)
                .where(eq(locations.googleLocationId, googleLocationId))
                .limit(1);

              // Extract primary category
              const primaryCat =
                loc.categories?.primaryCategory ?? loc.primaryCategory;
              const primaryCategoryId =
                primaryCat?.name?.replace("categories/", "") ?? null;

              // Extract additional categories
              const additionalCats =
                loc.categories?.additionalCategories?.map((cat) => ({
                  displayName: cat.displayName ?? "",
                  categoryId: cat.name?.replace("categories/", "") ?? "",
                })) ?? null;

              const locationData = {
                accountId: account.id,
                googleLocationId,
                locationName: loc.title ?? "Unnamed Location",
                storeCode: loc.storeCode ?? null,
                address: loc.storefrontAddress ?? null,
                primaryCategory: primaryCat?.displayName ?? null,
                primaryCategoryId,
                additionalCategories: additionalCats,
                serviceArea: loc.serviceArea ?? null,
                latitude: loc.latlng?.latitude?.toString() ?? null,
                longitude: loc.latlng?.longitude?.toString() ?? null,
                metadata: loc.metadata ?? null,
                lastSyncAt: new Date(),
              };

              let locationId: string;

              if (existing.length > 0) {
                // Update existing
                logger.info(`Updating existing location: ${googleLocationId}`);
                await db
                  .update(locations)
                  .set(locationData)
                  .where(eq(locations.googleLocationId, googleLocationId));

                locationId = existing[0].id;
                logger.info(`Updated location ${googleLocationId} with ID ${locationId}`);
              } else {
                // Insert new
                logger.info(`Inserting new location: ${googleLocationId}`);
                const inserted = await db
                  .insert(locations)
                  .values(locationData)
                  .returning({ id: locations.id });

                locationId = inserted[0].id;
                logger.info(`Inserted new location ${googleLocationId} with ID ${locationId}`);
              }

              allLocations.push({
                id: locationId,
                googleLocationId,
              });
            }

            // Rate limit protection - wait between pages
            if (pageToken) {
              await new Promise((resolve) => setTimeout(resolve, 500));
            }
          } catch (error) {
            // Handle rate limit errors gracefully
            if (
              error &&
              typeof error === "object" &&
              "code" in error &&
              (error as { code: number }).code === 429
            ) {
              logger.warn("Rate limit hit, will retry");
              throw error; // Let Inngest retry
            }

            logger.error(`Error fetching locations: ${error}`);
            throw error;
          }
        } while (pageToken);

        logger.info(
          `Synced ${allLocations.length} locations for account ${accountId}`
        );

        return allLocations;
      }
    );

    if (syncedLocations.length === 0) {
      logger.info(`No locations found for account ${accountId}`);
      return {
        success: true,
        message: "No locations to sync",
        locationsSynced: 0,
        reviewEventsDispatched: 0,
      };
    }

    // Step 4: Fan-out - Dispatch review sync for each location
    await step.sendEvent(
      "fan-out-review-syncs",
      syncedLocations.map((location) => ({
        name: "app/sync.location_reviews",
        data: {
          locationId: location.id,
          accountId: accountId,
        },
      }))
    );

    logger.info(
      `Successfully dispatched ${syncedLocations.length} review sync events for account ${accountId}`
    );

    return {
      success: true,
      message: `Synced ${syncedLocations.length} location(s) and dispatched review syncs`,
      locationsSynced: syncedLocations.length,
      reviewEventsDispatched: syncedLocations.length,
      account: {
        id: account.id,
        email: account.email,
      },
    };
  }
);
