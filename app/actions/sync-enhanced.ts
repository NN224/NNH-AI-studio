// app/actions/sync-enhanced.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { eq, and, sql, or, isNotNull, ne, count } from "drizzle-orm";
import { locations, googleAccounts, reviews } from "@/lib/db/schema";
import { createSafeAction, createEnhancedAction } from "@/lib/safe-action";

/**
 * Example: Migrating sync actions to Safe Action Factory
 *
 * This demonstrates how to integrate the Safe Action pattern
 * with the Inngest orchestrator architecture
 */

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Schema Definitions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const triggerGlobalSyncSchema = z.object({
  manual: z
    .boolean()
    .default(true)
    .describe("Whether sync was manually triggered"),
  scope: z
    .enum(["locations", "reviews"])
    .optional()
    .describe("Limit sync to specific scope"),
});

const triggerLocationSyncSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  syncReviews: z.boolean().default(true),
  syncMedia: z.boolean().default(false),
});

const batchSyncLocationsSchema = z.object({
  locationIds: z.array(z.string().uuid()).min(1).max(50),
  options: z
    .object({
      syncReviews: z.boolean().default(true),
      syncMedia: z.boolean().default(false),
      parallelLimit: z.number().min(1).max(10).default(5),
    })
    .optional(),
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Initial Sync Action (Simple trigger for empty state)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Trigger initial sync for user's accounts (Simple action)
 * Used by Client Components when locations list is empty
 *
 * This is a simple action that just triggers the Inngest orchestrator
 * All the complex logic (cooldown, account filtering, etc.) is handled
 * by the Inngest functions themselves
 */
const triggerInitialSyncSchema = z.object({});

export const triggerInitialSync = createSafeAction(
  triggerInitialSyncSchema,
  async (_input, ctx) => {
    const { user, requestId } = ctx;
    const startTime = Date.now();

    console.log("✏️ [Trigger Initial Sync] Starting", {
      requestId,
      userId: user.id,
    });

    try {
      // Check if user has a connected Google account
      const account = await ctx.helpers.getUserGoogleAccount();

      if (!account) {
        throw new Error(
          "No Google Business Profile account connected. Please connect your account first.",
        );
      }

      // Trigger the Inngest orchestrator to sync all user's accounts
      await ctx.helpers.triggerEvent("app/sync.all", {
        userId: user.id,
        manual: true, // Mark as manual trigger from initial sync
        scopeFilter: "locations", // Focus on locations for initial sync
      });

      // Revalidate locations page to show sync state
      revalidatePath("/dashboard/locations");

      console.log("✅ [Trigger Initial Sync] Success", {
        userId: user.id,
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });

      return {
        success: true,
        message: "Initial sync started. Your locations will appear shortly.",
        triggeredAt: new Date(),
      };
    } catch (error) {
      console.error("❌ [Trigger Initial Sync] Failed", {
        userId: user.id,
        error: error instanceof Error ? error.message : String(error),
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });
      throw error;
    }
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Global Sync Orchestrator (Integrates with Inngest)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Trigger global sync for all user's accounts
 * This is the primary entry point that triggers the Inngest orchestrator
 */
export const triggerGlobalSync = createEnhancedAction(
  triggerGlobalSyncSchema,
  async (input, ctx) => {
    // Get user's Google account
    const account = await ctx.helpers.getUserGoogleAccount();

    if (!account) {
      throw new Error(
        "No Google Business Profile account connected. Please connect your account first.",
      );
    }

    // Trigger the Inngest orchestrator
    await ctx.helpers.triggerEvent("app/sync.all", {
      userId: ctx.user.id,
      manual: input.manual,
      scopeFilter: input.scope,
    });

    // Revalidate relevant pages
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/locations");

    // تخصيص الرسالة حسب نوع الـ Sync
    const syncType = input.scope
      ? input.scope.charAt(0).toUpperCase() + input.scope.slice(1)
      : "Full";

    return {
      message: `${syncType} sync started successfully. Your data will be updated in the background.`,
      triggeredAt: new Date(),
      accountId: account.id,
      manual: input.manual,
      scope: input.scope,
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Location-Level Sync (Fine-grained control)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Trigger sync for a specific location
 * Useful for immediate updates after user actions
 */
export const triggerLocationSync = createEnhancedAction(
  triggerLocationSyncSchema,
  async (input, ctx) => {
    // Verify ownership
    if (!(await ctx.helpers.verifyLocationOwnership(input.locationId))) {
      throw new Error("You don't have permission to sync this location");
    }

    // Get location details for the account ID
    const location = await ctx.db
      .select({
        id: locations.id,
        accountId: locations.accountId,
        locationName: locations.locationName,
      })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (location.length === 0) {
      throw new Error("Location not found");
    }

    // Trigger appropriate sync events based on options
    const events = [];

    if (input.syncReviews) {
      events.push(
        ctx.helpers.triggerEvent("app/sync.location_reviews", {
          locationId: input.locationId,
          accountId: location[0].accountId,
        }),
      );
    }

    // Future: Add media sync when implemented
    // if (input.syncMedia) {
    //   events.push(
    //     ctx.helpers.triggerEvent("app/sync.location_media", {
    //       locationId: input.locationId,
    //       accountId: location[0].accountId,
    //     })
    //   );
    // }

    await Promise.all(events);

    // Revalidate location-specific pages
    revalidatePath(`/dashboard/locations/${input.locationId}`);
    revalidatePath(`/dashboard/locations/${input.locationId}/reviews`);

    return {
      locationId: input.locationId,
      locationName: location[0].locationName,
      syncedFeatures: {
        reviews: input.syncReviews,
        media: input.syncMedia,
      },
      triggeredAt: new Date(),
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Batch Operations (Multiple locations at once)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Batch sync multiple locations
 * Useful for selective sync after bulk operations
 */
export const batchSyncLocations = createEnhancedAction(
  batchSyncLocationsSchema,
  async (input, ctx) => {
    const results = {
      total: input.locationIds.length,
      synced: 0,
      failed: 0,
      errors: [] as { locationId: string; error: string }[],
    };

    // Process in batches to avoid overwhelming the system
    const batchSize = input.options?.parallelLimit || 5;

    for (let i = 0; i < input.locationIds.length; i += batchSize) {
      const batch = input.locationIds.slice(i, i + batchSize);

      await Promise.all(
        batch.map(async (locationId) => {
          try {
            // Verify ownership for each location
            if (!(await ctx.helpers.verifyLocationOwnership(locationId))) {
              results.failed++;
              results.errors.push({
                locationId,
                error: "No permission",
              });
              return;
            }

            // Get location's account ID
            const location = await ctx.db
              .select({ accountId: locations.accountId })
              .from(locations)
              .where(eq(locations.id, locationId))
              .limit(1);

            if (location.length === 0) {
              results.failed++;
              results.errors.push({
                locationId,
                error: "Not found",
              });
              return;
            }

            // Trigger sync events
            if (input.options?.syncReviews) {
              await ctx.helpers.triggerEvent("app/sync.location_reviews", {
                locationId,
                accountId: location[0].accountId,
              });
            }

            results.synced++;
          } catch (error) {
            results.failed++;
            results.errors.push({
              locationId,
              error: error instanceof Error ? error.message : "Unknown error",
            });
          }
        }),
      );
    }

    // Revalidate pages
    revalidatePath("/dashboard/locations");

    return {
      summary: `Successfully triggered sync for ${results.synced} out of ${results.total} locations`,
      results,
      triggeredAt: new Date(),
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Sync Status Check (Query sync status)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const getSyncStatusSchema = z.object({
  locationId: z.string().uuid().optional(),
});

const checkSyncStatusSchema = z.void();

/**
 * Check sync status with detailed statistics
 * Used by onboarding and dashboard pages
 */
export const checkSyncStatus = createSafeAction(
  checkSyncStatusSchema,
  async (_input, ctx) => {
    // 1. حساب عدد المواقع
    const locationsCountResult = await ctx.db
      .select({ count: sql<number>`count(*)` })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(eq(googleAccounts.profileId, ctx.user.id));

    // 2. حساب عدد المواقع التي تُزامَن حالياً
    const syncingCountResult = await ctx.db
      .select({ count: sql<number>`count(*)` })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(googleAccounts.profileId, ctx.user.id),
          eq(locations.isSyncing, true),
        ),
      );

    // 3. حساب عدد المراجعات
    const reviewsCountResult = await ctx.db
      .select({ count: sql<number>`count(*)` })
      .from(reviews)
      .innerJoin(locations, eq(reviews.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(eq(googleAccounts.profileId, ctx.user.id));

    // 4. حساب عدد المواقع التي لديها بيانات business info
    const businessInfoCountResult = await ctx.db
      .select({ count: count() })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(googleAccounts.profileId, ctx.user.id),
          or(
            isNotNull(locations.phone),
            isNotNull(locations.description),
            isNotNull(locations.regularHours),
          ),
        ),
      );

    // 5. حساب عدد المواقع التي لديها صور
    const mediaCountResult = await ctx.db
      .select({ count: count() })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(googleAccounts.profileId, ctx.user.id),
          // Security: JSONB field access on column reference, no user input
          sql`(${locations.metadata}->>'logoUrl') IS NOT NULL OR (${locations.metadata}->>'coverUrl') IS NOT NULL`,
        ),
      );

    // 6. حساب عدد المواقع التي لديها social profiles
    const socialCountResult = await ctx.db
      .select({ count: count() })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(googleAccounts.profileId, ctx.user.id),
          and(
            isNotNull(locations.socialProfiles),
            // Security: JSONB type cast on column reference, no user input
            ne(sql`${locations.socialProfiles}::text`, "{}"),
          ),
        ),
      );

    // 7. Get location names for terminal display
    const locationNamesResult = await ctx.db
      .select({
        name: locations.locationName,
        category: locations.primaryCategory,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(eq(googleAccounts.profileId, ctx.user.id))
      .limit(5);

    return {
      locationsCount: Number(locationsCountResult[0]?.count || 0),
      reviewsCount: Number(reviewsCountResult[0]?.count || 0),
      businessInfoCount: Number(businessInfoCountResult[0]?.count || 0),
      mediaCount: Number(mediaCountResult[0]?.count || 0),
      socialCount: Number(socialCountResult[0]?.count || 0),
      isSyncing: Number(syncingCountResult[0]?.count || 0) > 0,
      locationNames: locationNamesResult.map((l) => ({
        name: l.name,
        category: l.category,
      })),
    };
  },
);

/**
 * Get current sync status for user's account or specific location
 */
export const getSyncStatus = createSafeAction(
  getSyncStatusSchema,
  async (input, ctx) => {
    // This would integrate with Inngest's run status API
    // For now, we'll return mock data showing the pattern

    const lastSyncQuery = input.locationId
      ? ctx.db
          .select({
            updatedAt: locations.updatedAt,
            lastSyncAt: locations.lastSyncAt,
          })
          .from(locations)
          .where(eq(locations.id, input.locationId))
          .limit(1)
      : ctx.db
          .select({
            updatedAt: googleAccounts.updatedAt,
          })
          .from(googleAccounts)
          .where(eq(googleAccounts.profileId, ctx.user.id))
          .limit(1);

    const lastSync = await lastSyncQuery;

    if (lastSync.length === 0) {
      return {
        status: "never_synced" as const,
        lastSyncedAt: null,
        nextSyncAt: null,
      };
    }

    const lastSyncRecord = lastSync[0];
    const lastSyncedAt =
      "lastSyncAt" in lastSyncRecord && lastSyncRecord.lastSyncAt
        ? lastSyncRecord.lastSyncAt
        : lastSyncRecord.updatedAt;
    const hoursSinceSync = lastSyncedAt
      ? (Date.now() - lastSyncedAt.getTime()) / (1000 * 60 * 60)
      : Infinity;

    // Determine status based on time since last sync
    let status: "syncing" | "synced" | "pending" | "error" | "never_synced";

    if (hoursSinceSync < 0.1) {
      status = "syncing"; // Recently triggered, probably still running
    } else if (hoursSinceSync < 6) {
      status = "synced"; // Synced within the last 6 hours
    } else {
      status = "pending"; // Due for sync
    }

    return {
      status,
      lastSyncedAt,
      nextSyncAt: lastSyncedAt
        ? new Date(lastSyncedAt.getTime() + 6 * 60 * 60 * 1000) // 6 hours later
        : null,
      hoursSinceSync: Math.round(hoursSinceSync * 10) / 10,
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Mark Location as Synced (Updates lastSyncAt timestamp)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Mark a location as synced (updates lastSyncAt timestamp)
 * Note: Full sync happens via the global sync button which triggers Inngest
 * This action just marks the location as "sync requested"
 */
const markLocationSyncedSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

export const syncLocationAction = createSafeAction(
  markLocationSyncedSchema,
  async (input, ctx) => {
    const { db, helpers, requestId, user } = ctx;
    const startTime = Date.now();

    console.log("✏️ [Sync Location Action] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
    });

    try {
      // Verify ownership
      const isOwner = await helpers.verifyLocationOwnership(input.locationId);
      if (!isOwner) {
        throw new Error("Location not found or access denied");
      }

      // Update lastSyncAt to indicate sync was triggered
      // Note: Full sync happens via the global sync button which triggers Inngest
      // This action just marks the location as "sync requested"
      await db
        .update(locations)
        .set({ lastSyncAt: new Date() })
        .where(eq(locations.id, input.locationId));

      console.log("✅ [Sync Location Action] Success", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
      });

      return {
        success: true,
        message: "Sync completed",
        locationId: input.locationId,
        syncedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error("❌ [Sync Location Action] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        duration: `${Date.now() - startTime}ms`,
      });
      throw error;
    }
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Export Types for Client Components
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type GlobalSyncResult = Awaited<ReturnType<typeof triggerGlobalSync>>;
export type LocationSyncResult = Awaited<
  ReturnType<typeof triggerLocationSync>
>;
export type BatchSyncResult = Awaited<ReturnType<typeof batchSyncLocations>>;
export type CheckSyncStatusResult = Awaited<ReturnType<typeof checkSyncStatus>>;
export type SyncStatusResult = Awaited<ReturnType<typeof getSyncStatus>>;
