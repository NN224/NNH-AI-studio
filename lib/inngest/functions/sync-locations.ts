// lib/inngest/functions/sync-locations.ts
import { eq } from "drizzle-orm";
import { google } from "googleapis";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, locations, businessDna, knowledgeBase, keywords } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { getValidAccessToken } from "../utils/auth";
import { fetchLocationMedia, fetchCoordinatesFromPlaceId } from "@/lib/google/api-client";
import {
  createSmartDefaultDNA,
  createInitialKnowledgeBase,
  extractKeywords
} from "@/lib/business-dna/extractors";
import {
  generateBatchEmbeddings,
  prepareTextForEmbedding
} from "@/lib/ai/embeddings";
import type { GoogleLocation } from "@/lib/google/api-client";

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
                "name,storeCode,title,storefrontAddress,categories,serviceArea,latlng,metadata,phoneNumbers,websiteUri,regularHours,specialHours,profile",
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

              // Get coordinates - try latlng first, fallback to Places API
              let latitude: string | null = loc.latlng?.latitude?.toString() ?? null;
              let longitude: string | null = loc.latlng?.longitude?.toString() ?? null;

              // If no coordinates from Business Profile API, try Places API using placeId
              if (!latitude || !longitude) {
                const placeId = (loc.metadata as { placeId?: string } | null)?.placeId;
                if (placeId) {
                  logger.info(`Fetching coordinates from Places API for ${loc.title}`);
                  const coords = await fetchCoordinatesFromPlaceId(placeId);
                  if (coords) {
                    latitude = coords.latitude.toString();
                    longitude = coords.longitude.toString();
                    logger.info(`Got coordinates: ${latitude}, ${longitude}`);
                  }
                }
              }

              // Check if location exists - include metadata to preserve existing logo/cover
              const existing = await db
                .select({ id: locations.id, metadata: locations.metadata })
                .from(locations)
                .where(eq(locations.googleLocationId, googleLocationId))
                .limit(1);

              // Get existing metadata to preserve logo/cover if they weren't fetched
              const existingMeta = existing.length > 0
                ? (existing[0].metadata as { logoUrl?: string | null; coverUrl?: string | null; mapsUri?: string | null } | null)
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
                const mediaResourceName = googleLocationId.startsWith('accounts/')
                  ? googleLocationId
                  : `${accountName}/${googleLocationId}`;

                const media = await fetchLocationMedia(mediaResourceName, accessToken);
                logoUrl = media.logoUrl;
                coverUrl = media.coverUrl;
                if (logoUrl || coverUrl) {
                  logger.info(`Fetched media for ${loc.title}: logo=${!!logoUrl}, cover=${!!coverUrl}`);
                }
              } catch (mediaError) {
                logger.warn(`Failed to fetch media for ${googleLocationId}: ${mediaError}`);
              }

              // Fetch social profiles from attributes API
              let socialProfiles: Record<string, string> | null = null;
              try {
                const attributesUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${googleLocationId}/attributes`;
                const attrResponse = await fetch(attributesUrl, {
                  headers: { Authorization: `Bearer ${accessToken}` },
                });

                if (attrResponse.ok) {
                  const attrData = await attrResponse.json();
                  const attributes = attrData.attributes || [];

                  // Map Google attribute IDs to our platform IDs
                  const platformMapping: Record<string, string> = {
                    url_facebook: "facebook",
                    url_instagram: "instagram",
                    url_linkedin: "linkedin",
                    url_twitter: "twitter",
                    url_youtube: "youtube",
                    url_tiktok: "tiktok",
                    url_pinterest: "pinterest",
                    url_whatsapp: "whatsapp",
                  };

                  const profiles: Record<string, string> = {};
                  for (const attr of attributes) {
                    // Extract attribute ID from name (e.g., "locations/123/attributes/url_facebook")
                    const nameParts = (attr.name || "").split("/");
                    const attrId = nameParts[nameParts.length - 1];

                    const platformId = platformMapping[attrId];
                    if (platformId && attr.uriValues?.[0]?.uri) {
                      profiles[platformId] = attr.uriValues[0].uri;
                    }
                  }

                  if (Object.keys(profiles).length > 0) {
                    socialProfiles = profiles;
                    logger.info(`Fetched ${Object.keys(profiles).length} social profiles for ${loc.title}`);
                  }
                }
              } catch (socialError) {
                logger.warn(`Failed to fetch social profiles for ${googleLocationId}: ${socialError}`);
              }

              // Build enhanced metadata with images
              // Preserve existing logo/cover if new fetch returned null
              const enhancedMetadata = {
                ...(loc.metadata ?? {}),
                // Preserve existing values if new fetch failed
                logoUrl: logoUrl || existingMeta?.logoUrl || null,
                coverUrl: coverUrl || existingMeta?.coverUrl || null,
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
                specialHours: (loc as GoogleLocationFromAPI).specialHours?.specialHourPeriods ?? null,
                description: (loc as GoogleLocationFromAPI).profile?.description ?? null,
                socialProfiles,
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
                // Insert new location
                logger.info(`Inserting new location: ${googleLocationId}`);
                const inserted = await db
                  .insert(locations)
                  .values(locationData)
                  .returning({ id: locations.id });

                locationId = inserted[0].id;
                logger.info(`Inserted new location ${googleLocationId} with ID ${locationId}`);
              }

              // ✅ Check & Create/Update Business DNA (For BOTH new and existing locations)
              // This fixes the issue where existing locations wouldn't get DNA
              const existingDna = await db
                .select({
                  id: businessDna.id,
                  keyServices: businessDna.keyServices,
                  businessType: businessDna.businessType,
                })
                .from(businessDna)
                .where(eq(businessDna.locationId, locationId))
                .limit(1);

              // Create new DNA or update existing one with empty keyServices
              const needsUpdate = existingDna.length > 0 &&
                (existingDna[0].keyServices === null ||
                 (Array.isArray(existingDna[0].keyServices) && existingDna[0].keyServices.length === 0) ||
                 existingDna[0].businessType === "business");

              if (existingDna.length === 0 || needsUpdate) {
                try {
                  const isUpdate = needsUpdate && existingDna.length > 0;
                  logger.info(`${isUpdate ? "Updating" : "Creating"} Business DNA for location ${locationId}`);

                  // Create smart defaults from Google data
                  // Use the extracted primaryCat which handles both new and legacy API formats
                  // IMPORTANT: Use category name (e.g., "gcid:night_club") for matching since displayName might be localized (e.g., Arabic)
                  const categoryForMatching = primaryCat?.name?.replace("categories/", "").replace("gcid:", "") ?? primaryCat?.displayName ?? null;

                  const googleLocationData: GoogleLocation = {
                    name: googleLocationId,
                    title: loc.title ?? null,
                    storefrontAddress: loc.storefrontAddress ?? null,
                    categories: primaryCat ? {
                      primaryCategory: {
                        // Use the category ID for matching (e.g., "night_club" instead of "ملهى ليلي")
                        displayName: categoryForMatching,
                        name: primaryCat.name ?? null,
                      },
                    } : null,
                    phoneNumbers: loc.phoneNumbers ?? null,
                    websiteUri: loc.websiteUri ?? null,
                    regularHours: loc.regularHours ?? null,
                  };

                  const dnaDefaults = createSmartDefaultDNA(googleLocationData);

                  let dnaId: string;

                  if (isUpdate) {
                    // Update existing DNA with empty keyServices
                    await db
                      .update(businessDna)
                      .set({
                        businessType: dnaDefaults.businessType,
                        keyServices: dnaDefaults.keyServices,
                        updatedAt: new Date(),
                      })
                      .where(eq(businessDna.id, existingDna[0].id));

                    dnaId = existingDna[0].id;
                    logger.info(`Updated Business DNA ${dnaId} for location ${locationId} with keyServices: ${JSON.stringify(dnaDefaults.keyServices)}`);
                  } else {
                    // Insert new Business DNA with all recommended settings auto-filled
                    const [insertedDna] = await db
                      .insert(businessDna)
                      .values({
                        locationId,
                        // Voice settings
                        voiceTone: dnaDefaults.voiceTone,
                        languageStyle: dnaDefaults.languageStyle,
                        useEmojis: dnaDefaults.useEmojis,
                        signature: dnaDefaults.signature,
                        // Business info
                        businessType: dnaDefaults.businessType,
                        keyServices: dnaDefaults.keyServices,
                        contactPhone: dnaDefaults.contactPhone,
                        contactEmail: null,
                        knowledgeBase: dnaDefaults.knowledgeBase,
                        // Policies (auto-filled from recommended settings)
                        refundPolicy: dnaDefaults.refundPolicy,
                        bookingPolicy: dnaDefaults.bookingPolicy,
                        // Rules (auto-filled from recommended settings)
                        neverMention: dnaDefaults.neverMention,
                        allowDiscountOffers: dnaDefaults.allowDiscountOffers,
                        isActive: true,
                        version: 1,
                      })
                      .returning({ id: businessDna.id });

                    dnaId = insertedDna.id;
                    logger.info(`Created Business DNA ${dnaId} for location ${locationId}`);

                    // ✅ AUTO-CREATE KNOWLEDGE BASE entries (only for new DNA)
                    const kbEntries = createInitialKnowledgeBase(googleLocationData);

                    if (kbEntries.length > 0) {
                      // Insert entries and get their IDs
                      const insertedEntries = await db.insert(knowledgeBase).values(
                        kbEntries.map(entry => ({
                          dnaId: insertedDna.id,
                          question: entry.question,
                          answer: entry.answer,
                          category: entry.category,
                          usageCount: 0,
                          confidenceScore: 1.0,
                        }))
                      ).returning({ id: knowledgeBase.id, question: knowledgeBase.question, answer: knowledgeBase.answer });

                      logger.info(`Created ${kbEntries.length} knowledge base entries for DNA ${insertedDna.id}`);

                      // ✅ AUTO-GENERATE EMBEDDINGS for semantic search
                      try {
                        const textsToEmbed = insertedEntries.map(e =>
                          prepareTextForEmbedding(`${e.question} ${e.answer}`)
                        );

                        const embeddings = await generateBatchEmbeddings(textsToEmbed, 5);

                        // Update entries with embeddings
                        let embeddingCount = 0;
                        for (let i = 0; i < insertedEntries.length; i++) {
                          const embedding = embeddings[i];
                          if (embedding) {
                            await db
                              .update(knowledgeBase)
                              .set({
                                embedding: embedding,
                                embeddingUpdatedAt: new Date()
                              })
                              .where(eq(knowledgeBase.id, insertedEntries[i].id));
                            embeddingCount++;
                          }
                        }

                        logger.info(`Generated embeddings for ${embeddingCount}/${insertedEntries.length} FAQ entries`);
                      } catch (embeddingError) {
                        // Don't fail sync if embedding generation fails
                        logger.warn(`Failed to generate embeddings for FAQ entries: ${embeddingError}`);
                      }
                    }

                    // ✅ AUTO-CREATE KEYWORDS for Rank Tracker (only for new DNA)
                    const keywordTerms = extractKeywords(
                      googleLocationData.title || "Business",
                      googleLocationData.title,
                      primaryCat?.displayName ?? null,
                      googleLocationData.storefrontAddress
                    );

                    if (keywordTerms.length > 0) {
                      await db.insert(keywords).values(
                        keywordTerms.map(term => ({
                          locationId,
                          term,
                          isActive: true,
                        }))
                      );

                      logger.info(`Created ${keywordTerms.length} keywords for location ${locationId}`);
                    }
                  }
                } catch (dnaError) {
                  logger.error(`Failed to auto-create/update Business DNA for location ${locationId}: ${dnaError}`);
                  // Don't fail the entire sync if DNA creation/update fails
                }
              } else {
                logger.info(`Business DNA already exists for location ${locationId} with valid data, skipping`);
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

    // Step 4: Fan-out - Dispatch review AND media syncs in a single batch
    // This is more efficient than two separate sendEvent calls
    const childEvents = syncedLocations.flatMap((location) => [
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
    ]);

    await step.sendEvent("fan-out-child-syncs", childEvents);

    logger.info(
      `Successfully dispatched ${syncedLocations.length} review + ${syncedLocations.length} media sync events for account ${accountId}`
    );

    return {
      success: true,
      message: `Synced ${syncedLocations.length} location(s) and dispatched review + media syncs`,
      locationsSynced: syncedLocations.length,
      reviewEventsDispatched: syncedLocations.length,
      mediaEventsDispatched: syncedLocations.length,
      account: {
        id: account.id,
        email: account.email,
      },
    };
  }
);
