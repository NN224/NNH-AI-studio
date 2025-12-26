// app/actions/sync-trigger-example.ts
/**
 * ✅ REFERENCE IMPLEMENTATION: Sync Actions (Thin Wrapper Pattern)
 *
 * This file demonstrates the CORRECT way to structure sync trigger actions:
 * - Server Action is a THIN WRAPPER only
 * - NO business logic in the action
 * - Strictly validates auth and sends Inngest event
 * - ALL business logic stays in Inngest functions
 */

"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createSafeAction } from "@/lib/safe-action";
import { inngest } from "@/lib/inngest/client";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ✅ CORRECT PATTERN: Thin Wrapper for Global Sync
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Schema: No input needed (user ID comes from auth)
 */
const triggerGlobalSyncSchema = z.object({
  // Empty schema - we only need the authenticated user
});

/**
 * Trigger Global Sync for Current User
 *
 * This is a THIN WRAPPER that:
 * 1. ✅ Validates authentication (handled by createSafeAction)
 * 2. ✅ Sends event to Inngest orchestrator
 * 3. ✅ Revalidates UI paths
 * 4. ❌ NO business logic (that's in Inngest)
 *
 * Business logic lives in: lib/inngest/functions/sync-orchestrator.ts
 */
export const triggerGlobalSync = createSafeAction(
  "triggerGlobalSync",
  triggerGlobalSyncSchema,
  async (input, user) => {
    // THIN WRAPPER: Just send the event to Inngest
    await inngest.send({
      name: "app/sync.all",
      data: {
        userId: user.id,
        manual: true, // Triggered by user action
      },
    });

    // Revalidate relevant paths
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/locations");
    revalidatePath("/dashboard/reviews");

    // Return simple confirmation
    return {
      message: "Global sync started! Your data will be updated shortly.",
      triggeredAt: new Date().toISOString(),
    };
  }
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ✅ CORRECT PATTERN: Thin Wrapper for Account Sync
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const triggerAccountSyncSchema = z.object({
  accountId: z.string().uuid("Invalid account ID"),
});

/**
 * Trigger Sync for Specific Google Account
 *
 * THIN WRAPPER: Validates input and dispatches event to Inngest.
 * Business logic lives in: lib/inngest/functions/sync-locations.ts
 */
export const triggerAccountSync = createSafeAction(
  "triggerAccountSync",
  triggerAccountSyncSchema,
  async (input, user) => {
    // Optional: Verify user owns this account (ownership check)
    // This is acceptable validation logic in the wrapper
    // (Could also be in Inngest, but faster to fail early here)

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

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ✅ CORRECT PATTERN: Thin Wrapper for Location Review Sync
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const triggerReviewSyncSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

/**
 * Trigger Review Sync for Specific Location
 *
 * THIN WRAPPER: Validates and dispatches to Inngest.
 * Business logic lives in: lib/inngest/functions/sync-reviews.ts
 */
export const triggerReviewSync = createSafeAction(
  "triggerReviewSync",
  triggerReviewSyncSchema,
  async (input, user) => {
    // THIN WRAPPER: Send event
    await inngest.send({
      name: "app/sync.location_reviews",
      data: {
        locationId: input.locationId,
        accountId: "", // Will be fetched in Inngest function
      },
    });

    revalidatePath("/dashboard/reviews");

    return {
      message: "Review sync started!",
      locationId: input.locationId,
      triggeredAt: new Date().toISOString(),
    };
  }
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ❌ ANTI-PATTERN: DO NOT DO THIS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/*
// ❌ WRONG: Business logic in Server Action
export const triggerGlobalSyncWrong = createSafeAction(
  "triggerGlobalSyncWrong",
  schema,
  async (input, user) => {
    // ❌ DON'T: Fetch accounts here
    const accounts = await db.select().from(googleAccounts)...;

    // ❌ DON'T: Loop and process
    for (const account of accounts) {
      // ❌ DON'T: Make API calls here
      const locations = await fetchGoogleLocations(account);

      // ❌ DON'T: Database operations here
      await db.insert(locations).values(...)
    }

    // ❌ This should ALL be in Inngest!
  }
);

// ✅ CORRECT: Let Inngest handle it
export const triggerGlobalSyncCorrect = createSafeAction(..., async (input, user) => {
  await inngest.send({ name: "app/sync.all", data: { userId: user.id } });
  return { message: "Started!" };
});
*/

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📖 CLIENT-SIDE USAGE EXAMPLES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Example 1: Using in GlobalSyncButton component
 *
 * ```tsx
 * "use client";
 * import { useServerAction } from "@/hooks/use-server-action";
 * import { triggerGlobalSync } from "@/app/actions/sync-trigger-example";
 *
 * export function GlobalSyncButton() {
 *   const { execute, isPending } = useServerAction(triggerGlobalSync, {
 *     successMessage: "Sync started in background!",
 *   });
 *
 *   return (
 *     <button onClick={() => execute({})} disabled={isPending}>
 *       <RefreshCw className={isPending ? "animate-spin" : ""} />
 *       {isPending ? "Starting..." : "Sync All"}
 *     </button>
 *   );
 * }
 * ```
 */

/**
 * Example 2: Per-account sync button
 *
 * ```tsx
 * "use client";
 * import { useServerAction } from "@/hooks/use-server-action";
 * import { triggerAccountSync } from "@/app/actions/sync-trigger-example";
 *
 * export function AccountSyncButton({ accountId }: { accountId: string }) {
 *   const { execute, isPending } = useServerAction(triggerAccountSync);
 *
 *   return (
 *     <button onClick={() => execute({ accountId })} disabled={isPending}>
 *       {isPending ? "Syncing..." : "Sync Account"}
 *     </button>
 *   );
 * }
 * ```
 */

/**
 * Example 3: Location-specific review sync
 *
 * ```tsx
 * "use client";
 * import { useServerAction } from "@/hooks/use-server-action";
 * import { triggerReviewSync } from "@/app/actions/sync-trigger-example";
 *
 * export function LocationCard({ locationId }: { locationId: string }) {
 *   const { execute, isPending } = useServerAction(triggerReviewSync, {
 *     successMessage: "Review sync started!",
 *     onSuccess: () => {
 *       // Optional: Show notification or update local state
 *       console.log("Reviews are being synced in background");
 *     },
 *   });
 *
 *   return (
 *     <button onClick={() => execute({ locationId })} disabled={isPending}>
 *       {isPending ? "Syncing reviews..." : "Sync Reviews"}
 *     </button>
 *   );
 * }
 * ```
 */
