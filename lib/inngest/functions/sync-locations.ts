// lib/inngest/functions/sync-locations.ts
import { eq, count, and, inArray } from "drizzle-orm";
import { google } from "googleapis";
import type { GaxiosError } from "gaxios";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import {
  googleAccounts,
  locations,
  profiles,
  removedLocations,
  locationClaimConflicts,
  type LocationAttribute,
} from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { loadAccessToken } from "../utils/access-token";
import {
  fetchLocationMedia,
  fetchCoordinatesFromPlaceId,
  type GoogleLocation,
} from "@/lib/google/api-client";
import {
  getMaxLocations,
  getPlanConfig,
  type PlanId,
} from "@/lib/config/subscription-plans";
import { ATTRIBUTE_TO_PLATFORM } from "@/lib/google/social-attributes";
import { canClaimExistingLocation } from "@/lib/locations/claim-guard";

// ============================================================================
// Dead Letter Handler for Location Sync
// ============================================================================

/**
 * Handles permanent location sync failures.
 * Resets isSyncing flag and records error for all locations in the account.
 */
async function handleLocationSyncFailure(
  accountId: string,
  error: Error,
  logger: {
    error: (msg: string, data?: unknown) => void;
    info: (msg: string) => void;
  },
): Promise<void> {
  logger.error(
    `🚨 [Dead Letter] Location sync failed permanently for account: ${accountId}`,
    {
      error: error.message,
    },
  );

  try {
    // Reset all locations for this account
    await db
      .update(locations)
      .set({
        isSyncing: false,
        lastSyncStatus: "failed",
        lastSyncError: error.message.substring(0, 500),
        updatedAt: new Date(),
      })
      .where(eq(locations.accountId, accountId));

    logger.info(
      `[Dead Letter] Reset sync state for all locations in account ${accountId}`,
    );
  } catch (dbError) {
    logger.error(
      `[Dead Letter] Failed to reset location sync state: ${dbError}`,
    );
  }
}

// Types for Google My Business API responses
interface GoogleCategory {
  displayName?: string | null;
  name?: string | null; // e.g., "categories/gcid:night_club"
}

// Extended interface for Google location data from API
// Includes legacy fields like primaryCategory and profile
interface GoogleLocationFromAPI {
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
  primaryCategory?: GoogleCategory | null; // Legacy field from older API versions
  latlng?: {
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  metadata?: {
    hasGoogleUpdated?: boolean | null;
    mapsUri?: string | null;
  } | null;
  phoneNumbers?: {
    primaryPhone?: string | null;
    additionalPhones?: string[] | null;
  } | null;
  websiteUri?: string | null;
  regularHours?: {
    periods?: Array<{
      openDay?: string | null;
      openTime?: { hours?: number; minutes?: number } | null;
      closeDay?: string | null;
      closeTime?: { hours?: number; minutes?: number } | null;
    }> | null;
  } | null;
  specialHours?: {
    specialHourPeriods?: Array<{
      startDate?: { year: number; month: number; day: number };
      endDate?: { year: number; month: number; day: number };
      isClosed?: boolean;
      openTime?: { hours?: number; minutes?: number };
      closeTime?: { hours?: number; minutes?: number };
    }> | null;
  } | null;
  profile?: {
    description?: string | null;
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
  status: "connected" | "disconnected" | "expired";
  profileId: string;
};

/**
 * socialProfiles is only written when the attributes fetch succeeded, so a
 * failed fetch (429/500/throw) keeps the links already saved.
 */
export function socialProfilesUpdate(
  fetchedAttributes: LocationAttribute[] | null,
  socialProfiles: Record<string, string> | null,
): { socialProfiles?: Record<string, string> | null } {
  return fetchedAttributes !== null ? { socialProfiles } : {};
}

type UserPlanInfo = {
  planId: PlanId;
  planName: string;
  currentLocationCount: number;
  /** null = unlimited (Infinity does not survive step JSON serialization) */
  maxLocations: number | null;
  canAddMore: boolean;
};

/**
 * Load the owner's plan and current location count (across all their
 * Google accounts) to enforce the location cap during sync.
 */
async function loadUserPlanInfo(
  profileId: string,
  accountId: string,
): Promise<UserPlanInfo> {
  const [profile] = await db
    .select({
      subscriptionTier: profiles.subscriptionTier,
      paidLocations: profiles.paidLocations,
    })
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);

  if (profile === undefined) {
    throw new NonRetriableError(
      `User profile not found for account: ${accountId}`,
    );
  }

  const planId = profile.subscriptionTier as PlanId;
  const max = getMaxLocations(planId, profile.paidLocations);

  const [locationCount] = await db
    .select({ count: count() })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(eq(googleAccounts.profileId, profileId));
  const totalLocations = locationCount?.count ?? 0;

  return {
    planId,
    planName: getPlanConfig(planId).name,
    currentLocationCount: totalLocations,
    maxLocations: Number.isFinite(max) ? max : null,
    canAddMore: totalLocations < max,
  };
}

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
    onFailure: async ({ event, error, logger }) => {
      // Dead Letter Handler - reset sync state after all retries exhausted
      const accountId = event.data.event.data.accountId;
      await handleLocationSyncFailure(accountId, error, logger);
    },
  },
  { event: "app/sync.account_locations" },
  async ({ event, step, logger }) => {
    const { accountId } = event.data;
    // Set by a single-location manual sync: refresh only that location and
    // skip the child fan-out (the caller dispatches that location's syncs).
    const onlyGoogleLocationId = event.data.googleLocationId;

    logger.info(`Starting location sync for account: ${accountId}`);

    // Step 1: Fetch account details
    const account = (await step.run("fetch-account-details", async () => {
      const result = await db
        .select({
          id: googleAccounts.id,
          googleAccountId: googleAccounts.googleAccountId,
          googleEmail: googleAccounts.googleEmail,
          status: googleAccounts.status,
          profileId: googleAccounts.profileId,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.id, accountId))
        .limit(1);

      if (result.length === 0) {
        throw new NonRetriableError(`Account not found: ${accountId}`);
      }

      if (result[0].status !== "connected") {
        throw new NonRetriableError(
          `Account is not connected: ${accountId}. User needs to reconnect their Google account.`,
        );
      }

      const [record] = result;

      return {
        id: record.id,
        googleAccountId: record.googleAccountId,
        email: record.googleEmail,
        status: record.status,
        profileId: record.profileId,
      } as AccountRecord;
    })) as AccountRecord;

    // Step 1.5: Check user's plan limits
    const userPlanInfo = (await step.run("check-plan-limits", async () =>
      loadUserPlanInfo(account.profileId, accountId),
    )) as UserPlanInfo;

    logger.info(
      `User plan info: ${userPlanInfo.planName}, locations: ${userPlanInfo.currentLocationCount}/${userPlanInfo.maxLocations ?? "unlimited"}`,
    );

    // Step 3: Fetch and upsert locations from Google API
    const syncResult = await step.run(
      "fetch-and-upsert-locations",
      async () => {
        // Token is loaded here, never returned from a step (step state is persisted).
        const accessToken = await loadAccessToken(accountId);
        if (accessToken === null) {
          throw new NonRetriableError(
            `Could not get a valid Google token for account ${accountId}; status left unchanged, next sync will retry`,
          );
        }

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
          logger.info(
            `Fetching business accounts from Google for ${accountId}`,
          );
          const accountsResponse = await accountInfo.accounts.list();
          const accounts = accountsResponse.data.accounts;

          logger.info(`Google accounts response: ${JSON.stringify(accounts)}`);

          if (
            accounts === null ||
            accounts === undefined ||
            accounts.length === 0
          ) {
            logger.warn(`⚠️ [Sync Locations] No business accounts found`, {
              accountId,
              hint: "User may not have a Google Business Profile linked",
            });
            return {
              locations: [],
              skippedOverLimit: 0,
              skippedOwnedElsewhere: 0,
            };
          }

          accountName =
            accounts[0].name !== null &&
            accounts[0].name !== undefined &&
            accounts[0].name !== ""
              ? accounts[0].name
              : "";
          logger.info(`Using business account: ${accountName}`);
        } catch (error) {
          const gaxiosError = error as GaxiosError;
          const status = gaxiosError.response?.status;

          logger.error(
            `Failed to list business accounts for ${accountId}: ${error}`,
            { status, code: gaxiosError.code },
          );

          // Auth errors - non-retryable
          if (status === 401 || status === 403) {
            throw new NonRetriableError(
              `Google rejected the request (${status}) for account ${accountId}; status left unchanged, the next token refresh decides`,
            );
          }

          // Rate limit - let Inngest retry
          if (status === 429) {
            logger.warn("Rate limit hit while fetching accounts, will retry");
            throw error;
          }

          // Other errors - non-retryable (likely permission or account issues)
          throw new NonRetriableError(
            `Failed to retrieve Google Business account: ${gaxiosError.message || "Unknown error"}`,
          );
        }

        // Fetch all locations with pagination
        let pageToken: string | undefined;
        const allLocations: Array<{
          id: string;
          googleLocationId: string;
          isPaused?: boolean;
        }> = [];
        let insertedCount = 0;
        let skippedOverLimit = 0;
        const claimConflicts: Array<{
          googleLocationId: string;
          locationName: string | null;
        }> = [];
        const seenGoogleLocationIds = new Set<string>();

        // Load removed locations for this profile once per run
        const removedRows = await db
          .select({ googleLocationId: removedLocations.googleLocationId })
          .from(removedLocations)
          .where(eq(removedLocations.profileId, account.profileId));
        const removedLocationIds = new Set(
          removedRows.map((r) => r.googleLocationId),
        );

        do {
          try {
            logger.info(
              `Fetching locations from ${accountName} (pageToken: ${(pageToken ?? "") !== "" ? pageToken : "none"})`,
            );

            const response = await mybusiness.accounts.locations.list({
              parent: accountName,
              pageSize: 100,
              pageToken,
              readMask:
                "name,storeCode,title,storefrontAddress,categories,serviceArea,latlng,metadata,phoneNumbers,websiteUri,regularHours,specialHours,profile",
            });

            const data = response.data as ListLocationsResponse;
            const fetchedLocations = data.locations ?? [];
            pageToken = data.nextPageToken ?? undefined;

            logger.info(
              `Fetched ${fetchedLocations.length} locations from Google API (page ${(pageToken ?? "") !== "" ? "has more" : "final"})`,
            );

            // Upsert each location
            for (const loc of fetchedLocations) {
              if (
                loc.name === null ||
                loc.name === undefined ||
                loc.name === ""
              ) {
                logger.warn(
                  `Skipping location without name: ${JSON.stringify(loc)}`,
                );
                continue;
              }

              const googleLocationId = loc.name;
              if (
                onlyGoogleLocationId !== undefined &&
                googleLocationId !== onlyGoogleLocationId
              ) {
                continue;
              }
              seenGoogleLocationIds.add(googleLocationId);

              logger.info(
                `Processing location: ${googleLocationId} (${loc.title})`,
              );

              // Check if location exists - include owning profile to verify ownership chain
              const existing = await db
                .select({
                  id: locations.id,
                  metadata: locations.metadata,
                  ownerProfileId: googleAccounts.profileId,
                  pausedAt: locations.pausedAt,
                })
                .from(locations)
                .innerJoin(
                  googleAccounts,
                  eq(locations.accountId, googleAccounts.id),
                )
                .where(eq(locations.googleLocationId, googleLocationId))
                .limit(1);

              const existingOwnerProfileId =
                existing.length > 0 ? existing[0].ownerProfileId : null;

              if (
                !canClaimExistingLocation(
                  existingOwnerProfileId,
                  account.profileId,
                )
              ) {
                logger.warn(
                  `Location ${googleLocationId} is managed by another NNH user; skipping`,
                );
                claimConflicts.push({
                  googleLocationId,
                  locationName: loc.title ?? null,
                });
                continue;
              }

              // Get coordinates - try latlng first, fallback to Places API
              let latitude: string | null =
                loc.latlng?.latitude?.toString() ?? null;
              let longitude: string | null =
                loc.latlng?.longitude?.toString() ?? null;

              // If no coordinates from Business Profile API, try Places API using placeId
              if ((latitude ?? "") === "" || (longitude ?? "") === "") {
                const placeId = (loc.metadata as { placeId?: string } | null)
                  ?.placeId;
                if (
                  placeId !== null &&
                  placeId !== undefined &&
                  placeId !== ""
                ) {
                  logger.info(
                    `Fetching coordinates from Places API for ${loc.title}`,
                  );
                  const coords = await fetchCoordinatesFromPlaceId(placeId);
                  if (coords !== null && coords !== undefined) {
                    latitude = coords.latitude.toString();
                    longitude = coords.longitude.toString();
                    logger.info(`Got coordinates: ${latitude}, ${longitude}`);
                  }
                }
              }

              // Get existing metadata to preserve logo/cover if they weren't fetched
              const existingMeta =
                existing.length > 0
                  ? (existing[0].metadata as {
                      logoUrl?: string | null;
                      coverUrl?: string | null;
                      mapsUri?: string | null;
                      lastFullReviewSyncAt?: string | null;
                    } | null)
                  : null;

              // Extract primary category
              // Type assertion safe here as we know the API response structure
              const apiLoc = loc as GoogleLocationFromAPI;
              const primaryCat =
                apiLoc.categories?.primaryCategory ?? apiLoc.primaryCategory;
              const primaryCategoryId =
                primaryCat?.name?.replace("categories/", "") ?? null;

              // Extract additional categories
              const additionalCats =
                loc.categories?.additionalCategories?.map((cat) => ({
                  displayName: cat.displayName ?? "",
                  categoryId: cat.name?.replace("categories/", "") ?? "",
                })) ?? null;

              // Fetch media (logo & cover) for this location
              // Media API requires full path: accounts/{accountId}/locations/{locationId}
              let logoUrl: string | null = null;
              let coverUrl: string | null = null;
              try {
                // Build full resource name for media API
                // If googleLocationId already has accounts prefix, use it directly
                const mediaResourceName = googleLocationId.startsWith(
                  "accounts/",
                )
                  ? googleLocationId
                  : `${accountName}/${googleLocationId}`;

                const media = await fetchLocationMedia(
                  mediaResourceName,
                  accessToken,
                );
                logoUrl = media.logoUrl;
                coverUrl = media.coverUrl;
                if ((logoUrl ?? "") !== "" || (coverUrl ?? "") !== "") {
                  logger.info(
                    `Fetched media for ${loc.title}: logo=${Boolean(logoUrl)}, cover=${Boolean(coverUrl)}`,
                  );
                }
              } catch (mediaError) {
                logger.warn(
                  `Failed to fetch media for ${googleLocationId}: ${mediaError}`,
                );
              }

              // Fetch social profiles from attributes API
              let socialProfiles: Record<string, string> | null = null;
              let fetchedAttributes: LocationAttribute[] | null = null;
              let attributesSyncedAt: Date | null = null;
              try {
                const attributesUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${googleLocationId}/attributes`;
                const attrResponse = await fetch(attributesUrl, {
                  headers: { Authorization: `Bearer ${accessToken}` },
                });

                if (attrResponse.ok) {
                  const attrData = (await attrResponse.json()) as {
                    attributes?: unknown[];
                  };
                  const attributes = Array.isArray(attrData.attributes)
                    ? attrData.attributes
                    : [];

                  fetchedAttributes = attributes as LocationAttribute[];
                  attributesSyncedAt = new Date();

                  const profiles: Record<string, string> = {};
                  for (const attr of attributes) {
                    // Extract attribute ID from name (e.g., "locations/123/attributes/url_facebook")
                    const nameParts = (
                      (attr as { name?: string }).name ?? ""
                    ).split("/");
                    const attrId = nameParts[nameParts.length - 1];

                    const platformId: string | undefined =
                      ATTRIBUTE_TO_PLATFORM[attrId];
                    const uri = (
                      attr as { uriValues?: Array<{ uri?: string }> }
                    ).uriValues?.[0]?.uri;
                    if (
                      platformId !== undefined &&
                      uri !== null &&
                      uri !== undefined &&
                      uri !== ""
                    ) {
                      profiles[platformId] = uri;
                    }
                  }

                  if (Object.keys(profiles).length > 0) {
                    socialProfiles = profiles;
                    logger.info(
                      `Fetched ${Object.keys(profiles).length} social profiles for ${loc.title}`,
                    );
                  }
                }
              } catch (socialError) {
                logger.warn(
                  `Failed to fetch social profiles for ${googleLocationId}: ${socialError}`,
                );
              }

              // Build enhanced metadata with images
              // Preserve existing logo/cover if new fetch returned null
              const enhancedMetadata = {
                ...loc.metadata,
                // Keep the review-sync bookkeeping key; without it every
                // location sync would force a full review pass next hour.
                ...(typeof existingMeta?.lastFullReviewSyncAt === "string"
                  ? { lastFullReviewSyncAt: existingMeta.lastFullReviewSyncAt }
                  : {}),
                // Preserve existing values if new fetch failed
                logoUrl:
                  (logoUrl ?? "") !== ""
                    ? logoUrl
                    : (existingMeta?.logoUrl ?? null),
                coverUrl:
                  (coverUrl ?? "") !== ""
                    ? coverUrl
                    : (existingMeta?.coverUrl ?? null),
              };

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
                latitude,
                longitude,
                metadata: enhancedMetadata,
                // Business Info fields
                phone: loc.phoneNumbers?.primaryPhone ?? null,
                websiteUrl: loc.websiteUri ?? null,
                regularHours: loc.regularHours ?? null,
                specialHours:
                  (loc as GoogleLocationFromAPI).specialHours
                    ?.specialHourPeriods ?? null,
                description:
                  (loc as GoogleLocationFromAPI).profile?.description ?? null,
                ...socialProfilesUpdate(fetchedAttributes, socialProfiles),
                ...(fetchedAttributes !== null
                  ? { attributes: fetchedAttributes, attributesSyncedAt }
                  : {}),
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
                logger.info(
                  `Updated location ${googleLocationId} with ID ${locationId}`,
                );
              } else {
                // Skip if this location was previously removed by the user
                if (removedLocationIds.has(googleLocationId)) {
                  logger.info(
                    `Skipping previously removed location: ${googleLocationId}`,
                  );
                  continue;
                }

                // Check plan limit before inserting new location.
                // currentLocationCount already includes existing rows, so
                // only newly inserted ones are added on top.
                const totalAfterInsert =
                  userPlanInfo.currentLocationCount + insertedCount + 1;

                if (
                  userPlanInfo.maxLocations !== null &&
                  totalAfterInsert > userPlanInfo.maxLocations
                ) {
                  skippedOverLimit++;
                  continue; // Skip this location but continue syncing others
                }

                // Insert new location
                logger.info(`Inserting new location: ${googleLocationId}`);
                const inserted = await db
                  .insert(locations)
                  .values(locationData)
                  .returning({ id: locations.id });

                locationId = inserted[0].id;
                insertedCount++;
                logger.info(
                  `Inserted new location ${googleLocationId} with ID ${locationId}`,
                );
              }

              // DNA and KB sync are now handled by separate Inngest functions
              // They will be dispatched in the fan-out step below

              allLocations.push({
                id: locationId,
                googleLocationId,
                isPaused: existing.length > 0 && existing[0].pausedAt !== null,
              });
            }

            // Rate limit protection - wait between pages
            if (
              pageToken !== null &&
              pageToken !== undefined &&
              pageToken !== ""
            ) {
              await new Promise((resolve) => setTimeout(resolve, 500));
            }
          } catch (error) {
            const gaxiosError = error as GaxiosError;
            const status = gaxiosError.response?.status;

            // Log structured error info
            logger.error(`Error fetching locations for ${accountId}:`, {
              status,
              code: gaxiosError.code,
              message: gaxiosError.message,
            });

            // Rate limit - let Inngest retry with backoff
            if (status === 429) {
              logger.warn(
                "Rate limit hit while fetching locations, will retry",
              );
              throw error;
            }

            // Auth errors - non-retryable
            if (status === 401 || status === 403) {
              throw new NonRetriableError(
                `Google rejected the request (${status}) for account ${accountId}; status left unchanged, the next token refresh decides`,
              );
            }

            // Server errors (5xx) - retryable
            if (
              status !== null &&
              status !== undefined &&
              !Number.isNaN(status) &&
              status >= 500
            ) {
              logger.warn(
                `Server error (${status}) while fetching locations, will retry`,
              );
              throw error;
            }

            // Other errors - don't retry
            throw new NonRetriableError(
              `Failed to fetch locations: ${(gaxiosError.message ?? "") !== "" ? gaxiosError.message : "Unknown error"}`,
            );
          }
        } while (
          pageToken !== null &&
          pageToken !== undefined &&
          pageToken !== ""
        );

        // Upsert claim conflicts
        for (const conflict of claimConflicts) {
          await db
            .insert(locationClaimConflicts)
            .values({
              profileId: account.profileId,
              googleLocationId: conflict.googleLocationId,
              locationName: conflict.locationName,
              detectedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: [
                locationClaimConflicts.profileId,
                locationClaimConflicts.googleLocationId,
              ],
              set: {
                locationName: conflict.locationName,
                detectedAt: new Date(),
              },
            });
        }

        // Clear resolved conflicts seen in this sync run
        const activeConflictIds = new Set(
          claimConflicts.map((c) => c.googleLocationId),
        );
        const resolvedConflictIds = Array.from(seenGoogleLocationIds).filter(
          (id) => !activeConflictIds.has(id),
        );

        if (resolvedConflictIds.length > 0) {
          await db
            .delete(locationClaimConflicts)
            .where(
              and(
                eq(locationClaimConflicts.profileId, account.profileId),
                inArray(
                  locationClaimConflicts.googleLocationId,
                  resolvedConflictIds,
                ),
              ),
            );
        }

        logger.info(
          `Synced ${allLocations.length} locations for account ${accountId}`,
        );

        return {
          locations: allLocations,
          skippedOverLimit,
          skippedOwnedElsewhere: claimConflicts.length,
        };
      },
    );

    const syncedLocations = syncResult.locations;
    const { skippedOverLimit, skippedOwnedElsewhere } = syncResult;

    if (skippedOverLimit > 0) {
      logger.warn(
        `Location limit reached (max ${userPlanInfo.maxLocations}); skipped ${skippedOverLimit} new location(s)`,
      );
    }

    if (syncedLocations.length === 0) {
      logger.info(`No locations found for account ${accountId}`);
      return {
        success: true,
        message: "No locations to sync",
        locationsSynced: 0,
        reviewEventsDispatched: 0,
        skippedOverLimit,
        skippedOwnedElsewhere,
      };
    }

    // Step 4: Fan-out - Dispatch review, media, DNA, AND posts syncs in a single batch
    // Exclude paused locations from background sync fan-out
    const activeLocations = syncedLocations.filter(
      (location) => !location.isPaused,
    );
    const childEvents = activeLocations.flatMap((location) => [
      {
        name: "app/sync.location_reviews" as const,
        data: {
          locationId: location.id,
          accountId: accountId,
        },
      },
      {
        name: "app/sync.location_media" as const,
        data: {
          locationId: location.id,
          accountId: accountId,
        },
      },
      {
        name: "app/sync.location_dna" as const,
        data: {
          locationId: location.id,
          googleLocationId: location.googleLocationId,
          accountId: accountId,
        },
      },
      {
        name: "resource/posts.sync" as const,
        data: {
          locationId: location.id,
        },
      },
    ]);

    if (onlyGoogleLocationId !== undefined) {
      return {
        success: true,
        message: `Refreshed details for location ${onlyGoogleLocationId}`,
        locationsSynced: syncedLocations.length,
        skippedOverLimit,
        skippedOwnedElsewhere,
      };
    }

    if (childEvents.length > 0) {
      await step.sendEvent("fan-out-child-syncs", childEvents);
    }

    logger.info(
      `Successfully dispatched ${activeLocations.length} review + media + DNA + posts sync events for account ${accountId} (${syncedLocations.length - activeLocations.length} paused locations skipped)`,
    );

    return {
      success: true,
      message: `Synced ${syncedLocations.length} location(s) and dispatched syncs for ${activeLocations.length} active location(s)`,
      locationsSynced: syncedLocations.length,
      reviewEventsDispatched: activeLocations.length,
      mediaEventsDispatched: activeLocations.length,
      dnaEventsDispatched: activeLocations.length,
      postsEventsDispatched: activeLocations.length,
      skippedOverLimit,
      skippedOwnedElsewhere,
      account: {
        id: account.id,
        email: account.email,
      },
    };
  },
);
