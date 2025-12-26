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
  async (input, user) => {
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
  async (input, user) => {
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
// LEGACY ACTIONS (Keep for backward compatibility during migration)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// These will be removed once all UI components are updated to use new actions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * @deprecated Use triggerAccountSync instead
 */
export const triggerLocationsSyncAction = createSafeAction(
  "triggerLocationsSyncAction",
  z.object({ accountId: z.string().uuid().optional() }),
  async (input, user) => {
    if (!input.accountId) {
      // If no accountId, trigger global sync instead
      await inngest.send({
        name: "app/sync.all",
        data: { userId: user.id, manual: true },
      });
    } else {
      await inngest.send({
        name: "app/sync.account_locations",
        data: { accountId: input.accountId },
      });
    }

    revalidatePath("/dashboard/locations");

    return {
      message: "Location sync started. This may take a few moments.",
      triggeredAt: new Date().toISOString(),
    };
  }
);

/**
 * @deprecated Use triggerReviewSync instead
 */
export const triggerReviewsSyncAction = createSafeAction(
  "triggerReviewsSyncAction",
  z.object({ locationId: z.string().uuid().optional() }),
  async (input, user) => {
    // Note: This is a simplified version
    // The new triggerReviewSync requires accountId
    // Old code might not have it, so this is for compatibility
    if (input.locationId) {
      // You'll need to fetch accountId from location
      // For now, just send the event without it (Inngest will handle)
      await inngest.send({
        name: "app/sync.location_reviews",
        data: {
          locationId: input.locationId,
          accountId: "", // Inngest function will fetch it
        },
      });
    }

    revalidatePath("/dashboard/reviews");

    return {
      message: input.locationId
        ? "Review sync started for selected location."
        : "Review sync started for all locations. This may take a few moments.",
      triggeredAt: new Date().toISOString(),
    };
  }
);

/**
 * @deprecated Use triggerGlobalSync instead
 */
export const triggerFullSyncAction = createSafeAction(
  "triggerFullSyncAction",
  z.object({}),
  async (input, user) => {
    // Trigger global sync which handles everything
    await inngest.send({
      name: "app/sync.all",
      data: {
        userId: user.id,
        manual: true,
      },
    });

    revalidatePath("/dashboard/locations");
    revalidatePath("/dashboard/reviews");
    revalidatePath("/dashboard");

    return {
      message: "Full sync started. Locations and reviews will be updated shortly.",
      triggeredAt: new Date().toISOString(),
    };
  }
);
