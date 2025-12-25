// lib/inngest/functions/sync-locations.ts
import { eq } from "drizzle-orm";
import { google } from "googleapis";
import { inngest } from "../client";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";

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
 * Refresh access token if expired
 */
async function refreshAccessToken(
  accountId: string,
  refreshToken: string
): Promise<string | null> {
  try {
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const { credentials } = await oauth2Client.refreshAccessToken();

    if (!credentials.access_token) {
      return null;
    }

    // Update token in database
    await db
      .update(googleAccounts)
      .set({
        accessToken: credentials.access_token,
        tokenExpiresAt: credentials.expiry_date
          ? new Date(credentials.expiry_date)
          : null,
        updatedAt: new Date(),
      })
      .where(eq(googleAccounts.id, accountId));

    return credentials.access_token;
  } catch (error) {
    console.error("Failed to refresh token:", error);
    return null;
  }
}

/**
 * Get valid access token, refreshing if necessary
 */
async function getValidAccessToken(account: {
  id: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: Date | null;
}): Promise<string | null> {
  const now = new Date();
  const bufferMs = 5 * 60 * 1000; // 5 minute buffer

  // Check if token is expired or about to expire
  if (
    account.tokenExpiresAt &&
    account.tokenExpiresAt.getTime() - bufferMs < now.getTime()
  ) {
    return refreshAccessToken(account.id, account.refreshToken);
  }

  return account.accessToken;
}

/**
 * Sync Locations Function
 * Fetches locations from Google My Business API and upserts into database
 */
export const syncLocations = inngest.createFunction(
  {
    id: "sync-locations",
    name: "Sync Google Business Locations",
    retries: 3,
    throttle: {
      limit: 10,
      period: "1m", // Max 10 runs per minute
    },
  },
  { event: "app/sync.locations" },
  async ({ event, step, logger }) => {
    const { accountId } = event.data;

    // Step 1: Get Google accounts to sync
    const accountsToSync = await step.run("fetch-accounts", async () => {
      const query = db
        .select({
          id: googleAccounts.id,
          googleAccountId: googleAccounts.googleAccountId,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.status, "connected"));

      if (accountId) {
        return query.where(eq(googleAccounts.id, accountId));
      }

      return query;
    });

    if (accountsToSync.length === 0) {
      logger.info("No connected Google accounts found");
      return { success: true, message: "No accounts to sync", synced: 0 };
    }

    let totalSynced = 0;

    // Step 2: Process each account
    for (const account of accountsToSync) {
      const syncResult = await step.run(
        `sync-account-${account.id}`,
        async () => {
          // Get valid access token
          const accessToken = await getValidAccessToken(account);

          if (!accessToken) {
            // Mark account as expired
            await db
              .update(googleAccounts)
              .set({ status: "expired", updatedAt: new Date() })
              .where(eq(googleAccounts.id, account.id));

            logger.warn(`Token expired for account ${account.id}`);
            return { synced: 0, error: "Token expired" };
          }

          // Initialize Google My Business API
          const oauth2Client = getOAuth2Client();
          oauth2Client.setCredentials({ access_token: accessToken });

          const mybusiness = google.mybusinessbusinessinformation({
            version: "v1",
            auth: oauth2Client,
          });

          // First, get the account info to find the account name
          const accountInfo = google.mybusinessaccountmanagement({
            version: "v1",
            auth: oauth2Client,
          });

          let accountName: string;
          try {
            const accountsResponse = await accountInfo.accounts.list();
            const accounts = accountsResponse.data.accounts;
            
            if (!accounts || accounts.length === 0) {
              logger.warn(`No business accounts found for ${account.id}`);
              return { synced: 0, error: "No business accounts" };
            }

            // Use the first account or find matching one
            accountName = accounts[0].name ?? "";
          } catch (error) {
            logger.error(`Failed to list business accounts: ${error}`);
            return { synced: 0, error: "Failed to list accounts" };
          }

          // Fetch all locations with pagination
          let pageToken: string | undefined;
          let syncedCount = 0;

          do {
            try {
              const response = await mybusiness.accounts.locations.list({
                parent: accountName,
                pageSize: 100,
                pageToken,
                readMask: "name,storeCode,title,storefrontAddress,categories,serviceArea,latlng,metadata,phoneNumbers,websiteUri,regularHours,profile",
              });

              const data = response.data as ListLocationsResponse;
              const fetchedLocations = data.locations ?? [];
              pageToken = data.nextPageToken ?? undefined;

              // Upsert each location
              for (const loc of fetchedLocations) {
                if (!loc.name) continue;

                const googleLocationId = loc.name;

                // Check if location exists
                const existing = await db
                  .select({ id: locations.id })
                  .from(locations)
                  .where(eq(locations.googleLocationId, googleLocationId))
                  .limit(1);

                // Extract primary category from categories object or legacy field
                const primaryCat = loc.categories?.primaryCategory ?? loc.primaryCategory;
                const primaryCategoryId = primaryCat?.name?.replace("categories/", "") ?? null;
                
                // Extract additional categories
                const additionalCats = loc.categories?.additionalCategories?.map(cat => ({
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

                if (existing.length > 0) {
                  // Update existing
                  await db
                    .update(locations)
                    .set(locationData)
                    .where(eq(locations.googleLocationId, googleLocationId));
                } else {
                  // Insert new
                  await db.insert(locations).values(locationData);
                }

                syncedCount++;
              }

              // Rate limit protection - wait between pages
              if (pageToken) {
                await new Promise((resolve) => setTimeout(resolve, 500));
              }
            } catch (error) {
              // Handle rate limit errors
              if (
                error &&
                typeof error === "object" &&
                "code" in error &&
                (error as { code: number }).code === 429
              ) {
                logger.warn("Rate limit hit, will retry");
                throw error; // Let Inngest retry
              }
              throw error;
            }
          } while (pageToken);

          return { synced: syncedCount };
        }
      );

      totalSynced += syncResult.synced;
    }

    logger.info(`Sync complete. Total locations synced: ${totalSynced}`);

    return {
      success: true,
      message: `Synced ${totalSynced} locations from ${accountsToSync.length} account(s)`,
      synced: totalSynced,
    };
  }
);
