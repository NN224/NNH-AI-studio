// app/actions/sync.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";
import { createClient } from "@/lib/supabase/server"; // <--- هذا هو السطر الذي كان ناقصاً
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
 * Trigger global sync orchestrator for all user accounts
 * This is the new unified entry point that triggers sync for all accounts owned by the user
 */
export async function triggerGlobalSync(): Promise<SyncResult> {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to start sync.",
        errorCode: "NO_AUTH",
      };
    }

    // Send event to the sync orchestrator
    await inngest.send({
      name: "app/sync.all",
      data: {
        userId: user.id,
        manual: true,
      },
    });

    // Revalidate all relevant paths
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/locations");
    revalidatePath("/dashboard/reviews");

    return {
      success: true,
      message: "Global sync started! All your locations and reviews will be updated shortly.",
    };
  } catch (error) {
    console.error("Trigger global sync error:", error);
    return {
      success: false,
      error: "Failed to start global sync. Please try again.",
      errorCode: "API_ERROR",
    };
  }
}

/**
 * Trigger manual sync for locations
 */
export async function triggerLocationsSyncAction(
  accountId?: string
): Promise<SyncResult> {
  try {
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

    await inngest.send({
      name: "app/sync.locations",
      data: {
        accountId,
      },
    });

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

    await inngest.send({
      name: "app/sync.reviews",
      data: {
        locationId,
      },
    });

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
 * Direct sync locations from Google API
 */
export async function syncLocationsAction(): Promise<SyncResult> {
  try {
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

    const accountMgmt = createAccountManagementClient(accessToken);
    const businessInfo = createBusinessInfoClient(accessToken);

    let syncedCount = 0;
    let totalLocations = 0;

    try {
      const accountsResponse = await accountMgmt.accounts.list();
      const gmbAccounts = accountsResponse.data.accounts || [];

      for (const gmbAccount of gmbAccounts) {
        if (!gmbAccount.name) continue;

        let pageToken: string | undefined;

        do {
          await delay(300);

          const locationsResponse = await businessInfo.accounts.locations.list({
            parent: gmbAccount.name,
            pageSize: 100,
            pageToken,
            readMask: "name,storeCode,title,storefrontAddress,latlng,categories,metadata,websiteUri,phoneNumbers",
          });

          const fetchedLocations = (locationsResponse.data.locations || []) as GoogleLocation[];
          pageToken = locationsResponse.data.nextPageToken ?? undefined;

          for (const loc of fetchedLocations) {
            if (!loc.name || !loc.title) continue;

            totalLocations++;
            const googleLocationId = loc.name;

            const existing = await db
              .select({ id: locations.id })
              .from(locations)
              .where(eq(locations.googleLocationId, googleLocationId))
              .limit(1);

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
 * Direct sync reviews from Google API (Debugging Version)
 */
export async function syncReviewsAction(locationId?: string): Promise<SyncResult> {
  console.log("🚀 [DEBUG] Starting syncReviewsAction...");

  try {
    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      console.error("❌ [DEBUG] User not authenticated");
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
        googleAccountId: googleAccounts.googleAccountId, // This is critical
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      console.error("❌ [DEBUG] No Google account found in DB");
      return {
        success: false,
        error: "No Google account connected.",
        errorCode: "NO_ACCOUNT",
      };
    }

    const account = googleAccount[0];
    console.log(`✅ [DEBUG] Found Google Account. ID: ${account.googleAccountId}`);

    // 3. Get valid access token
    const accessToken = await getValidAccessToken(account);
    if (!accessToken) {
        console.error("❌ [DEBUG] Failed to get Access Token");
        return { success: false, error: "Token expired", errorCode: "TOKEN_EXPIRED" };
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

    console.log(`ℹ️ [DEBUG] Found ${locationsToSync.length} locations to sync.`);

    if (locationsToSync.length === 0) {
      return {
        success: false,
        error: "No locations found.",
        errorCode: "NO_ACCOUNT",
      };
    }

    const mybusiness = createMyBusinessClient(accessToken);
    let syncedCount = 0;

    try {
      for (const loc of locationsToSync) {
        console.log(`🔄 [DEBUG] Processing location: ${loc.locationName} (${loc.googleLocationId})`);

        // --- Fix Parent ID ---
        let accountName = account.googleAccountId;
        if (!accountName) {
             console.error("❌ [CRITICAL] account.googleAccountId is NULL/UNDEFINED!");
             continue;
        }
        
        if (!accountName.startsWith("accounts/")) {
          accountName = `accounts/${accountName}`;
        }

        const validParent = `${accountName}/${loc.googleLocationId}`;
        console.log(`🔑 [DEBUG] API Request Parent ID: "${validParent}"`);

        let pageToken: string | undefined;
        let loopCounter = 0;

        do {
          console.log(`📡 [DEBUG] Calling Google API... (Page ${loopCounter + 1})`);
          
          const reviewsResponse = await mybusiness.accounts.locations.reviews.list({
            parent: validParent,
            pageSize: 50,
            pageToken,
          });

          const fetchedReviews = (reviewsResponse.data.reviews || []) as GoogleReview[];
          console.log(`📥 [DEBUG] Google returned: ${fetchedReviews.length} reviews.`);

          if (fetchedReviews.length === 0) {
              console.warn("⚠️ [DEBUG] No reviews returned from Google for this location.");
          }

          pageToken = reviewsResponse.data.nextPageToken ?? undefined;

          for (const review of fetchedReviews) {
            if (!review.reviewId) continue;
            
            const googleReviewId = review.reviewId;
            const starRating = parseStarRating(review.starRating);
            const reviewDate = review.createTime ? new Date(review.createTime) : new Date();

            const reviewData = {
                reviewerName: review.reviewer?.displayName ?? "Anonymous",
                reviewerPhotoUrl: review.reviewer?.profilePhotoUrl ?? null,
                starRating,
                comment: review.comment ?? null,
                reply: review.reviewReply?.comment ?? null,
                isReplied: !!review.reviewReply?.comment,
                reviewDate,
            };

            const existing = await db.select({ id: reviews.id }).from(reviews).where(eq(reviews.googleReviewId, googleReviewId)).limit(1);

            if (existing.length > 0) {
              await db.update(reviews).set(reviewData).where(eq(reviews.googleReviewId, googleReviewId));
            } else {
              await db.insert(reviews).values({
                locationId: loc.id,
                googleReviewId,
                ...reviewData,
              });
            }
            syncedCount++;
          }
          loopCounter++;
        } while (pageToken);

        await db.update(locations).set({
            isSyncing: false,
            lastSyncAt: new Date(),
          }).where(eq(locations.id, loc.id));
        
        // Update location stats (average rating and total review count)
        const stats = await db
          .select({
            count: sql<number>`count(*)`,
            avgRating: sql<number>`ROUND(AVG(star_rating)::numeric, 1)`,
          })
          .from(reviews)
          .where(eq(reviews.locationId, loc.id));
        
        if (stats.length > 0) {
          await db.update(locations).set({
            averageRating: stats[0].avgRating?.toString() ?? null,
            totalReviewCount: Number(stats[0].count) || 0,
          }).where(eq(locations.id, loc.id));
          
          console.log(`📊 [DEBUG] Updated stats for ${loc.locationName}: ${stats[0].avgRating} avg, ${stats[0].count} reviews`);
        }
      }
    } catch (apiError: any) {
        console.error("💣 [DEBUG] API Error:", apiError);
        console.error("💣 [DEBUG] Error Details:", apiError.response?.data);
        throw apiError; 
    }

    revalidatePath("/dashboard/reviews");
    console.log(`✅ [DEBUG] Sync Complete. Total synced: ${syncedCount}`);
    
    return {
      success: true,
      message: `Synced ${syncedCount} reviews.`,
      stats: { synced: syncedCount, total: syncedCount },
    };

  } catch (error) {
    console.error("💥 [DEBUG] Fatal Error:", error);
    return { success: false, error: "Error during sync" };
  }
}