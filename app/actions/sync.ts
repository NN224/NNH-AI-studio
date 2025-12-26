// app/actions/sync.ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { inngest } from "@/lib/inngest/client";
import { createSafeAction } from "@/lib/safe-action";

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
  "triggerGlobalSync",
  triggerGlobalSyncSchema,
  async (input, user) => {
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
  "triggerSmartSync",
  triggerSmartSyncSchema,
  async (input, user) => {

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
  "triggerAccountSync",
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
  "triggerReviewSync",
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

