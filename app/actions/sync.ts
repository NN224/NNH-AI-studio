// app/actions/sync.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import {
  getValidAccessToken,
  createAccountManagementClient,
  createBusinessInfoClient,
  createMyBusinessClient,
  parseStarRating,
  isRateLimitError,
  isAuthError,
  delay,
  type GoogleLocation,
  type GoogleReview,
} from "@/lib/google/api-client";

interface SyncResult {
  success: boolean;
  message?: string;
  error?: string;
  errorCode?: "NO_AUTH" | "NO_ACCOUNT" | "TOKEN_EXPIRED" | "RATE_LIMIT" | "API_ERROR";
  stats?: {
    synced: number;
    total: number;
  };
}

/**
 * Trigger manual sync for locations
 */
export async function triggerLocationsSyncAction(
  accountId?: string
): Promise<SyncResult> {
  try {
    // Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to sync locations.",
      };
    }

    // Send event to Inngest
    await inngest.send({
      name: "app/sync.locations",
      data: {
        accountId,
      },
    });

    // Revalidate the locations page
    revalidatePath("/dashboard/locations");

    return {
      success: true,
      message: "Location sync started. This may take a few moments.",
    };
  } catch (error) {
    console.error("Trigger locations sync error:", error);
    return {
      success: false,
      error: "Failed to start location sync. Please try again.",
    };
  }
}

/**
 * Trigger manual sync for reviews
 */
export async function triggerReviewsSyncAction(
  locationId?: string
): Promise<SyncResult> {
  try {
    // Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to sync reviews.",
      };
    }

    // Send event to Inngest
    await inngest.send({
      name: "app/sync.reviews",
      data: {
        locationId,
      },
    });

    // Revalidate the reviews page
    revalidatePath("/dashboard/reviews");

    return {
      success: true,
      message: locationId
        ? "Review sync started for selected location."
        : "Review sync started for all locations. This may take a few moments.",
    };
  } catch (error) {
    console.error("Trigger reviews sync error:", error);
    return {
      success: false,
      error: "Failed to start review sync. Please try again.",
    };
  }
}

/**
 * Trigger full sync (locations + reviews)
 */
export async function triggerFullSyncAction(): Promise<SyncResult> {
  try {
    // Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to start sync.",
      };
    }

    // Send both events
    await inngest.send([
      {
        name: "app/sync.locations",
        data: {},
      },
      {
        name: "app/sync.reviews",
        data: {},
      },
    ]);

    // Revalidate pages
    revalidatePath("/dashboard/locations");
    revalidatePath("/dashboard/reviews");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: "Full sync started. Locations and reviews will be updated shortly.",
    };
  } catch (error) {
    console.error("Trigger full sync error:", error);
    return {
      success: false,
      error: "Failed to start sync. Please try again.",
    };
  }
}

/**
 * Direct sync locations from Google API (immediate, not via Inngest)
 */
export async function syncLocationsAction(): Promise<SyncResult> {
  try {
    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to sync locations.",
        errorCode: "NO_AUTH",
      };
    }

    // 2. Get user's Google account
    const googleAccount = await db
      .select({
        id: googleAccounts.id,
        googleAccountId: googleAccounts.googleAccountId,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: false,
        error: "No Google account connected. Please connect your Google Business Profile.",
        errorCode: "NO_ACCOUNT",
      };
    }

    const account = googleAccount[0];

    if (account.status === "disconnected" || account.status === "expired") {
      return {
        success: false,
        error: "Your Google connection has expired. Please reconnect.",
        errorCode: "TOKEN_EXPIRED",
      };
    }

    // 3. Get valid access token
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));

      return {
        success: false,
        error: "Google token expired. Please reconnect your account.",
        errorCode: "TOKEN_EXPIRED",
      };
    }

    // 4. Fetch accounts from Google
    const accountMgmt = createAccountManagementClient(accessToken);
    const businessInfo = createBusinessInfoClient(accessToken);

    let syncedCount = 0;
    let totalLocations = 0;

    try {
      // List all accounts
      const accountsResponse = await accountMgmt.accounts.list();
      const gmbAccounts = accountsResponse.data.accounts || [];

      for (const gmbAccount of gmbAccounts) {
        if (!gmbAccount.name) continue;

        // 5. List locations for each account
        let pageToken: string | undefined;

        do {
          await delay(300); // Rate limit protection

          const locationsResponse = await businessInfo.accounts.locations.list({
            parent: gmbAccount.name,
            pageSize: 100,
            pageToken,
            readMask: "name,storeCode,title,storefrontAddress,latlng,categories,metadata,websiteUri,phoneNumbers",
          });

          const fetchedLocations = (locationsResponse.data.locations || []) as GoogleLocation[];
          pageToken = locationsResponse.data.nextPageToken ?? undefined;

          // Debug: Log first location's full data
          if (fetchedLocations.length > 0) {
            console.log("=== SYNC DEBUG: First location RAW data ===");
            console.log("Categories:", JSON.stringify(fetchedLocations[0].categories, null, 2));
            console.log("Has additionalCategories:", !!fetchedLocations[0].categories?.additionalCategories);
            console.log("additionalCategories count:", fetchedLocations[0].categories?.additionalCategories?.length ?? 0);
          }

          // 6. Upsert each location
          for (const loc of fetchedLocations) {
            if (!loc.name || !loc.title) continue;

            totalLocations++;
            const googleLocationId = loc.name;

            // Check if location exists
            const existing = await db
              .select({ id: locations.id })
              .from(locations)
              .where(eq(locations.googleLocationId, googleLocationId))
              .limit(1);

            // Extract category IDs
            const primaryCategoryId = loc.categories?.primaryCategory?.name?.replace("categories/", "") ?? null;
            const additionalCats = loc.categories?.additionalCategories?.map((cat: any) => ({
              displayName: cat.displayName ?? "",
              categoryId: cat.name?.replace("categories/", "") ?? "",
            })) ?? null;

            const locationData = {
              locationName: loc.title,
              storeCode: loc.storeCode ?? null,
              address: loc.storefrontAddress ?? null,
              primaryCategory: loc.categories?.primaryCategory?.displayName ?? null,
              primaryCategoryId,
              additionalCategories: additionalCats,
              latitude: loc.latlng?.latitude?.toString() ?? null,
              longitude: loc.latlng?.longitude?.toString() ?? null,
              metadata: {
                websiteUri: loc.websiteUri,
                phoneNumbers: loc.phoneNumbers,
                mapsUri: loc.metadata?.mapsUri,
              },
              lastSyncAt: new Date(),
            };

            if (existing.length > 0) {
              await db
                .update(locations)
                .set(locationData)
                .where(eq(locations.googleLocationId, googleLocationId));
            } else {
              await db.insert(locations).values({
                accountId: account.id,
                googleLocationId,
                ...locationData,
              });
            }

            syncedCount++;
          }
        } while (pageToken);
      }
    } catch (apiError) {
      if (isRateLimitError(apiError)) {
        return {
          success: false,
          error: "Rate limit exceeded. Please wait a few minutes and try again.",
          errorCode: "RATE_LIMIT",
        };
      }
      if (isAuthError(apiError)) {
        await db
          .update(googleAccounts)
          .set({ status: "expired", updatedAt: new Date() })
          .where(eq(googleAccounts.id, account.id));

        return {
          success: false,
          error: "Authentication failed. Please reconnect your Google account.",
          errorCode: "TOKEN_EXPIRED",
        };
      }
      throw apiError;
    }

    // 7. Revalidate the locations page
    revalidatePath("/dashboard/locations");

    return {
      success: true,
      message: `Synced ${syncedCount} location${syncedCount !== 1 ? "s" : ""} from Google.`,
      stats: { synced: syncedCount, total: totalLocations },
    };
  } catch (error) {
    console.error("Sync locations error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to sync locations.",
      errorCode: "API_ERROR",
    };
  }
}

/**
 * Direct sync reviews from Google API (immediate, not via Inngest)
 */
export async function syncReviewsAction(locationId?: string): Promise<SyncResult> {
  try {
    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to sync reviews.",
        errorCode: "NO_AUTH",
      };
    }

    // 2. Get user's Google account
    const googleAccount = await db
      .select({
        id: googleAccounts.id,
        googleAccountId: googleAccounts.googleAccountId,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: false,
        error: "No Google account connected.",
        errorCode: "NO_ACCOUNT",
      };
    }

    const account = googleAccount[0];

    if (account.status === "disconnected" || account.status === "expired") {
      return {
        success: false,
        error: "Your Google connection has expired. Please reconnect.",
        errorCode: "TOKEN_EXPIRED",
      };
    }

    // 3. Get valid access token
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));

      return {
        success: false,
        error: "Google token expired. Please reconnect your account.",
        errorCode: "TOKEN_EXPIRED",
      };
    }

    // 4. Get locations to sync
    let locationsToSync;
    if (locationId) {
      locationsToSync = await db
        .select({
          id: locations.id,
          googleLocationId: locations.googleLocationId,
          locationName: locations.locationName,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);
    } else {
      locationsToSync = await db
        .select({
          id: locations.id,
          googleLocationId: locations.googleLocationId,
          locationName: locations.locationName,
        })
        .from(locations)
        .where(eq(locations.accountId, account.id));
    }

    if (locationsToSync.length === 0) {
      return {
        success: false,
        error: "No locations found. Please sync locations first.",
        errorCode: "NO_ACCOUNT",
      };
    }

    // 5. Initialize Google My Business v4 API for reviews
    const mybusiness = createMyBusinessClient(accessToken);

    let syncedCount = 0;
    let totalReviews = 0;

    try {
      for (const loc of locationsToSync) {
        // Mark location as syncing
        await db
          .update(locations)
          .set({ isSyncing: true })
          .where(eq(locations.id, loc.id));

        // Construct proper parent ID for Google My Business API v4
        // Format: accounts/{accountId}/locations/{locationId}
        let accountName = account.googleAccountId;
        // If the ID doesn't start with "accounts/", prepend it
        if (!accountName.startsWith("accounts/")) {
          accountName = `accounts/${accountName}`;
        }

        // Combine account and location to form the complete parent path
        const validParent = `${accountName}/${loc.googleLocationId}`;

        // Debug log to verify the parent format
        console.log(`Fetching reviews for parent: ${validParent}`);

        let pageToken: string | undefined;

        do {
          await delay(500); // Rate limit protection

          const reviewsResponse = await mybusiness.accounts.locations.reviews.list({
            parent: validParent,
            pageSize: 50,
            pageToken,
          });

          const fetchedReviews = (reviewsResponse.data.reviews || []) as GoogleReview[];
          pageToken = reviewsResponse.data.nextPageToken ?? undefined;

          // 6. Upsert each review
          for (const review of fetchedReviews) {
            if (!review.reviewId || !review.reviewer?.displayName) continue;

            totalReviews++;
            const googleReviewId = review.reviewId;
            const starRating = parseStarRating(review.starRating);
            const reviewDate = review.createTime
              ? new Date(review.createTime)
              : new Date();

            // Check if review exists
            const existing = await db
              .select({ id: reviews.id })
              .from(reviews)
              .where(eq(reviews.googleReviewId, googleReviewId))
              .limit(1);

            const reviewData = {
              reviewerName: review.reviewer.displayName,
              reviewerPhotoUrl: review.reviewer.profilePhotoUrl ?? null,
              starRating,
              comment: review.comment ?? null,
              reply: review.reviewReply?.comment ?? null,
              isReplied: !!review.reviewReply?.comment,
              reviewDate,
            };

            if (existing.length > 0) {
              await db
                .update(reviews)
                .set(reviewData)
                .where(eq(reviews.googleReviewId, googleReviewId));
            } else {
              await db.insert(reviews).values({
                locationId: loc.id,
                googleReviewId,
                ...reviewData,
              });
            }

            syncedCount++;
          }
        } while (pageToken);

        // Update location stats and mark as not syncing
        const locationReviews = await db
          .select({ starRating: reviews.starRating })
          .from(reviews)
          .where(eq(reviews.locationId, loc.id));

        const totalCount = locationReviews.length;
        const avgRating =
          totalCount > 0
            ? (
                locationReviews.reduce((sum, r) => sum + r.starRating, 0) /
                totalCount
              ).toFixed(1)
            : null;

        await db
          .update(locations)
          .set({
            totalReviewCount: totalCount,
            averageRating: avgRating,
            isSyncing: false,
            lastSyncAt: new Date(),
          })
          .where(eq(locations.id, loc.id));
      }
    } catch (apiError) {
      // Reset syncing state on error
      for (const loc of locationsToSync) {
        await db
          .update(locations)
          .set({ isSyncing: false })
          .where(eq(locations.id, loc.id));
      }

      if (isRateLimitError(apiError)) {
        return {
          success: false,
          error: "Rate limit exceeded. Please wait a few minutes and try again.",
          errorCode: "RATE_LIMIT",
        };
      }
      if (isAuthError(apiError)) {
        await db
          .update(googleAccounts)
          .set({ status: "expired", updatedAt: new Date() })
          .where(eq(googleAccounts.id, account.id));

        return {
          success: false,
          error: "Authentication failed. Please reconnect your Google account.",
          errorCode: "TOKEN_EXPIRED",
        };
      }
      throw apiError;
    }

    // 7. Revalidate the reviews page
    revalidatePath("/dashboard/reviews");
    revalidatePath("/dashboard/locations");

    return {
      success: true,
      message: `Synced ${syncedCount} review${syncedCount !== 1 ? "s" : ""} from Google.`,
      stats: { synced: syncedCount, total: totalReviews },
    };
  } catch (error) {
    console.error("Sync reviews error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to sync reviews.",
      errorCode: "API_ERROR",
    };
  }
}
