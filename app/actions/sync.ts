// app/actions/sync.ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { inngest } from "@/lib/inngest/client";
import { createSafeAction } from "@/lib/safe-action";
import { sql, and, eq } from "drizzle-orm";
import { locations, googleAccounts, reviews } from "@/lib/db/schema";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// THIN WRAPPER PATTERN: Sync Trigger Actions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// These actions ONLY:
// 1. Validate authentication (handled by createSafeAction)
// 2. Validate input (Zod schemas)
// 3. Send event to Inngest orchestrator
// 4. Revalidate UI paths
// 5. Return confirmation message
//
// ALL business logic lives in Inngest functions:
// - lib/inngest/functions/sync-orchestrator.ts
// - lib/inngest/functions/sync-locations.ts
// - lib/inngest/functions/sync-reviews.ts
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Trigger Global Sync for Current User
 *
 * THIN WRAPPER: Sends event to Inngest sync orchestrator
 * Business logic: lib/inngest/functions/sync-orchestrator.ts
 */
const triggerGlobalSyncSchema = z.object({
  // Empty schema - user ID comes from authentication
});

export const triggerGlobalSync = createSafeAction(
  triggerGlobalSyncSchema,
  async (input, ctx) => {
    const { user } = ctx;
    // THIN WRAPPER: Send event to Inngest orchestrator
    await inngest.send({
      name: "app/sync.all",
      data: {
        userId: user.id,
        manual: true, // Triggered by user action (not CRON)
      },
    });

    // Revalidate all relevant paths
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/locations");
    revalidatePath("/dashboard/reviews");

    return {
      message: "Global sync started! Your locations and reviews will be updated shortly.",
      triggeredAt: new Date().toISOString(),
      userId: user.id,
    };
  }
);

/**
 * Trigger Smart Sync with Specific Scope
 *
 * THIN WRAPPER: Allows targeted sync operations
 * Unified interface for all sync types
 */
const triggerSmartSyncSchema = z.object({
  scope: z.enum(["locations", "reviews", "questions"]),
});

export const triggerSmartSync = createSafeAction(
  triggerSmartSyncSchema,
  async (input, ctx) => {
    const { user } = ctx;

    // Route to appropriate sync based on scope
    switch (input.scope) {
      case "locations":
        // Trigger locations-only sync
        await inngest.send({
          name: "app/sync.all",
          data: {
            userId: user.id,
            manual: true,
            scopeFilter: "locations", // Orchestrator will handle this
          },
        });
        revalidatePath("/dashboard/locations");
        break;

      case "reviews":
        // Trigger reviews-only sync
        await inngest.send({
          name: "app/sync.all",
          data: {
            userId: user.id,
            manual: true,
            scopeFilter: "reviews", // Orchestrator will handle this
          },
        });
        revalidatePath("/dashboard/reviews");
        break;

      case "questions":
        // Trigger Q&A sync (when implemented)
        await inngest.send({
          name: "app/sync.all",
          data: {
            userId: user.id,
            manual: true,
            scopeFilter: "questions", // For future implementation
          },
        });
        revalidatePath("/dashboard");
        break;
    }

    // Always revalidate dashboard
    revalidatePath("/dashboard");

    return {
      scope: input.scope.charAt(0).toUpperCase() + input.scope.slice(1),
      message: `${input.scope} sync started successfully!`,
      triggeredAt: new Date().toISOString(),
      userId: user.id,
    };
  }
);

/**
 * Trigger Account-Level Location Sync
 *
 * THIN WRAPPER: Sends event for specific Google account
 * Business logic: lib/inngest/functions/sync-locations.ts
 */
const triggerAccountSyncSchema = z.object({
  accountId: z.string().uuid("Invalid account ID format"),
});

export const triggerAccountSync = createSafeAction(
  triggerAccountSyncSchema,
  async (input, _user) => {
    // THIN WRAPPER: Send event to Inngest
    await inngest.send({
      name: "app/sync.account_locations",
      data: {
        accountId: input.accountId,
      },
    });

    revalidatePath("/dashboard/locations");

    return {
      message: "Account sync started!",
      accountId: input.accountId,
      triggeredAt: new Date().toISOString(),
    };
  }
);

/**
 * Trigger Location-Level Review Sync
 *
 * THIN WRAPPER: Sends event for specific location's reviews
 * Business logic: lib/inngest/functions/sync-reviews.ts
 */
const triggerReviewSyncSchema = z.object({
  locationId: z.string().uuid("Invalid location ID format"),
  accountId: z.string().uuid("Invalid account ID format"),
});

export const triggerReviewSync = createSafeAction(
  triggerReviewSyncSchema,
  async (input, _user) => {
    // THIN WRAPPER: Send event to Inngest
    await inngest.send({
      name: "app/sync.location_reviews",
      data: {
        locationId: input.locationId,
        accountId: input.accountId,
      },
    });

    revalidatePath("/dashboard/reviews");

    return {
      message: "Review sync started for location!",
      locationId: input.locationId,
      triggeredAt: new Date().toISOString(),
    };
  }
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Sync Status Check (Smart Polling Support)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const checkSyncStatus = createSafeAction(
  z.void(),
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
      .where(and(
        eq(googleAccounts.profileId, ctx.user.id),
        eq(locations.isSyncing, true)
      ));

    // 3. حساب عدد المراجعات
    const reviewsCountResult = await ctx.db
      .select({ count: sql<number>`count(*)` })
      .from(reviews)
      .innerJoin(locations, eq(reviews.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(eq(googleAccounts.profileId, ctx.user.id));

    // 4. حساب عدد المواقع التي لديها بيانات business info
    const businessInfoCountResult = await ctx.db
      .select({ count: sql<number>`count(*)` })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(and(
        eq(googleAccounts.profileId, ctx.user.id),
        sql`${locations.phone} IS NOT NULL OR ${locations.description} IS NOT NULL OR ${locations.regularHours} IS NOT NULL`
      ));

    // 5. حساب عدد المواقع التي لديها صور
    const mediaCountResult = await ctx.db
      .select({ count: sql<number>`count(*)` })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(and(
        eq(googleAccounts.profileId, ctx.user.id),
        sql`(${locations.metadata}->>'logoUrl') IS NOT NULL OR (${locations.metadata}->>'coverUrl') IS NOT NULL`
      ));

    // 6. حساب عدد المواقع التي لديها social profiles
    const socialCountResult = await ctx.db
      .select({ count: sql<number>`count(*)` })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(and(
        eq(googleAccounts.profileId, ctx.user.id),
        sql`${locations.socialProfiles} IS NOT NULL AND ${locations.socialProfiles}::text != '{}'`
      ));

    return {
      locationsCount: Number(locationsCountResult[0]?.count || 0),
      reviewsCount: Number(reviewsCountResult[0]?.count || 0),
      businessInfoCount: Number(businessInfoCountResult[0]?.count || 0),
      mediaCount: Number(mediaCountResult[0]?.count || 0),
      socialCount: Number(socialCountResult[0]?.count || 0),
      isSyncing: Number(syncingCountResult[0]?.count || 0) > 0,
    };
  }
);
