// lib/inngest/functions/sync-locations.ts
import { eq } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import {
  googleAccounts,
  locations,
  removedLocations,
  type LocationAttribute,
} from "@/lib/db/schema";
import {
  googleErrorStatus,
  listBusinessLocations,
  SYNC_READ_MASK,
  type BusinessLocations,
} from "@/lib/google/business-locations";
import { syncListError } from "../utils/google-list-error";
import { loadAccessToken } from "../utils/access-token";
import {
  markAccountLocationsSynced,
  saveClaimConflicts,
  type ClaimConflict,
} from "../utils/account-locations-sync";
import {
  fetchLocationMedia,
  fetchCoordinatesFromPlaceId,
} from "@/lib/google/api-client";
import {
  decideNewLocationImport,
  loadUserPlanInfo,
  type UserPlanInfo,
} from "../utils/location-plan";
import {
  buildChildSyncEvents,
  liveStatusFields,
  rebalanceAfterLiveChange,
  type SyncedLocation,
} from "../utils/location-live-sync";
import { isGoogleLocationLive } from "@/lib/locations/google-live";
import { fetchLocationAttributes } from "../utils/location-attributes";
import {
  resolveExistingLocation,
  updateOwnedLocation,
} from "../utils/location-ownership";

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
 * 2. Update the locations it owns; insert a new one only when the customer
 *    chose it (importGoogleLocationIds) or it is the account's only one at
 *    its first sync (decideNewLocationImport)
 * 3. Fan-out: Dispatch review sync for each location
 */
type AccountRecord = {
  id: string;
  googleAccountId: string;
  email: string;
  status: "connected" | "disconnected" | "expired";
  profileId: string;
  /** Just connected or reconnected: its first full sync has not finished. */
  neverSynced: boolean;
  /** google_accounts.is_demo: no Google connection, never synced. */
  isDemo: boolean;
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

export const syncLocations = inngest.createFunction(
  {
    id: "sync-locations",
    name: "Sync Locations for Single Account",
    retries: 3,
    concurrency: [
      {
        // One run per account at a time: the connect dispatch and app/sync.all
        // can arrive together and would race on inserting the same locations.
        limit: 1,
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
          lastLocationsSyncAt: googleAccounts.lastLocationsSyncAt,
          isDemo: googleAccounts.isDemo,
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
        neverSynced: record.lastLocationsSyncAt === null,
        isDemo: record.isDemo,
      } as AccountRecord;
    })) as AccountRecord;

    if (account.isDemo) {
      logger.info(`Account ${accountId} is a demo account; no location sync`);
      return { skipped: "demo_account" };
    }

    // The single-profile import belongs to an account's first sync, whoever
    // dispatched it: the connect callback, or a client / cron sync that ran
    // before it (they would otherwise race on which run sees the profile).
    const autoImportIfSingle =
      event.data.autoImportIfSingle === true || account.neverSynced;

    // One timestamp per run (a step result survives retries) for both the
    // locations' lastSeenOnGoogleAt and the account's lastLocationsSyncAt.
    const runAt = new Date(
      await step.run("run-started-at", () => new Date().toISOString()),
    );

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

        let listed: BusinessLocations;
        try {
          listed = await listBusinessLocations(accessToken, SYNC_READ_MASK);
        } catch (error) {
          logger.error(`Failed to list locations for ${accountId}`, {
            status: googleErrorStatus(error),
          });
          throw syncListError(error, accountId);
        }

        if (listed.accountName === null) {
          logger.warn(`⚠️ [Sync Locations] No business accounts found`, {
            accountId,
            hint: "User may not have a Google Business Profile linked",
          });
          return {
            locations: [],
            skippedOverLimit: 0,
            skippedOwnedElsewhere: 0,
            leftToOtherAccount: 0,
            liveStatusChanges: 0,
            googleLocationCount: 0,
            unimportedCount: 0,
          };
        }
        const accountName = listed.accountName;
        // Every location Google returned: decides the single-profile import.
        const returnedCount = listed.locations.filter(
          (loc) => (loc.name ?? "") !== "",
        ).length;
        logger.info(
          `Fetched ${returnedCount} locations of ${accountName} from Google`,
        );

        const allLocations: SyncedLocation[] = [];
        let insertedCount = 0;
        let liveStatusChanges = 0;
        let skippedOverLimit = 0;
        let unimportedCount = 0;
        let leftToOtherAccount = 0;
        const claimConflicts: ClaimConflict[] = [];
        const seenGoogleLocationIds = new Set<string>();

        // Load removed locations for this profile once per run
        const removedRows = await db
          .select({ googleLocationId: removedLocations.googleLocationId })
          .from(removedLocations)
          .where(eq(removedLocations.profileId, account.profileId));
        const removedLocationIds = new Set(
          removedRows.map((r) => r.googleLocationId),
        );
        for (const loc of listed.locations) {
          if (loc.name === null || loc.name === undefined || loc.name === "") {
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

          const { existing, ownership } = await resolveExistingLocation(
            googleLocationId,
            { accountId: account.id, profileId: account.profileId },
          );
          if (ownership === "leave") {
            leftToOtherAccount++;
            continue; // its owner account's sync writes it and fans out
          }
          const isLive = isGoogleLocationLive(loc.metadata);
          const live = liveStatusFields(
            existing?.isLiveOnGoogle ?? null,
            isLive,
            new Date(),
          );

          if (ownership === "conflict") {
            logger.warn(
              `Location ${googleLocationId} is managed by another NNH user; skipping`,
            );
            claimConflicts.push({
              googleLocationId,
              locationName: loc.title ?? null,
            });
            continue;
          }

          // A new location is decided before any media / Places call for it.
          if (existing === null) {
            // Removed by the customer: its own notice offers it back.
            if (removedLocationIds.has(googleLocationId)) continue;
            const verdict = decideNewLocationImport({
              googleLocationId,
              importGoogleLocationIds: event.data.importGoogleLocationIds,
              autoImportIfSingle,
              googleLocationCount: returnedCount,
              isLive,
              plan: userPlanInfo,
              liveInsertedThisRun: insertedCount,
            });
            if (verdict !== "insert") {
              unimportedCount++;
              if (verdict === "over_limit") skippedOverLimit++;
              continue;
            }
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
            if (placeId !== null && placeId !== undefined && placeId !== "") {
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
          const existingMeta = (existing?.metadata ?? null) as {
            logoUrl?: string | null;
            coverUrl?: string | null;
            mapsUri?: string | null;
            lastFullReviewSyncAt?: string | null;
          } | null;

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
            const mediaResourceName = googleLocationId.startsWith("accounts/")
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

          const { fetchedAttributes, socialProfiles, attributesSyncedAt } =
            await fetchLocationAttributes(
              googleLocationId,
              loc.title,
              accessToken,
              logger,
            );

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
            // Google's OPEN / CLOSED_TEMPORARILY / CLOSED_PERMANENTLY, read by the schema report.
            openStatus: loc.openInfo?.status ?? null,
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
              (loc as GoogleLocationFromAPI).specialHours?.specialHourPeriods ??
              null,
            description:
              (loc as GoogleLocationFromAPI).profile?.description ?? null,
            ...socialProfilesUpdate(fetchedAttributes, socialProfiles),
            ...(fetchedAttributes !== null
              ? { attributes: fetchedAttributes, attributesSyncedAt }
              : {}),
            ...live.fields,
            lastSyncAt: new Date(),
            lastSeenOnGoogleAt: runAt,
          };

          let locationId: string;

          if (existing !== null) {
            // Own row, or taken over from an owner that is no longer valid
            logger.info(
              `Updating existing location: ${googleLocationId} (${ownership})`,
            );
            const updatedId = await updateOwnedLocation(
              googleLocationId,
              existing.accountId,
              locationData,
            );
            if (updatedId === null) {
              leftToOtherAccount++;
              continue; // another account took it over meanwhile
            }

            locationId = updatedId;
            if (live.changed) liveStatusChanges++;
            logger.info(
              `Updated location ${googleLocationId} with ID ${locationId} (live on Google: ${isLive})`,
            );
          } else {
            // Insert new location (decided before the Google calls above)
            logger.info(`Inserting new location: ${googleLocationId}`);
            const inserted = await db
              .insert(locations)
              .values(locationData)
              .returning({ id: locations.id });

            locationId = inserted[0].id;
            if (isLive) insertedCount++;
            logger.info(
              `Inserted new location ${googleLocationId} with ID ${locationId}`,
            );
          }

          // DNA and KB sync are now handled by separate Inngest functions
          // They will be dispatched in the fan-out step below

          allLocations.push({
            id: locationId,
            googleLocationId,
            pausedAt: live.fields.pausedAt ?? existing?.pausedAt ?? null,
            isLiveOnGoogle: isLive,
          });
        }

        await saveClaimConflicts(
          account.profileId,
          claimConflicts,
          seenGoogleLocationIds,
        );

        logger.info(
          `Synced ${allLocations.length} locations for account ${accountId}; left ${leftToOtherAccount} to another account of the same profile`,
        );

        return {
          locations: allLocations,
          skippedOverLimit,
          skippedOwnedElsewhere: claimConflicts.length,
          leftToOtherAccount,
          liveStatusChanges,
          googleLocationCount: seenGoogleLocationIds.size,
          unimportedCount,
        };
      },
    );

    // Only a full account sync proves every location of the account was fetched.
    if (onlyGoogleLocationId === undefined) {
      await step.run("mark-account-locations-synced", () =>
        markAccountLocationsSynced(
          accountId,
          runAt,
          syncResult.googleLocationCount,
          syncResult.unimportedCount,
        ),
      );
    }

    // A location that went live or stopped being live changes what the plan
    // covers: re-apply the cap before deciding which locations fan out.
    const syncedLocations: SyncedLocation[] =
      syncResult.liveStatusChanges > 0
        ? await step.run("rebalance-after-live-change", () =>
            rebalanceAfterLiveChange(account.profileId, syncResult.locations),
          )
        : syncResult.locations;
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

    // Step 4: Fan-out - review, media, DNA and posts syncs in a single batch,
    // for live, active locations only (paused or not live on Google skipped)
    const { events: childEvents, activeCount } = buildChildSyncEvents(
      accountId,
      syncedLocations,
    );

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
      `Successfully dispatched ${activeCount} review + media + DNA + posts sync events for account ${accountId} (${syncedLocations.length - activeCount} paused or not live on Google skipped)`,
    );

    return {
      success: true,
      message: `Synced ${syncedLocations.length} location(s) and dispatched syncs for ${activeCount} active location(s)`,
      locationsSynced: syncedLocations.length,
      reviewEventsDispatched: activeCount,
      mediaEventsDispatched: activeCount,
      dnaEventsDispatched: activeCount,
      postsEventsDispatched: activeCount,
      skippedOverLimit,
      skippedOwnedElsewhere,
      account: {
        id: account.id,
        email: account.email,
      },
    };
  },
);
