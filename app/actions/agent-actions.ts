// app/actions/agent-actions.ts
// Server Actions for retrieving agent actions

"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { agentActions, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";

// ============================================================================
// Zod Schemas
// ============================================================================

const getPendingActionsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  limit: z.number().min(1).max(50).default(10),
});

// ============================================================================
// Safe Actions
// ============================================================================

/**
 * Get pending actions for a location
 *
 * Flow:
 * 1. Verify ownership (User → GoogleAccount → Location)
 * 2. Fetch pending_approval actions for the location
 * 3. Return the actions
 */
export const getPendingActionsAction = createSafeAction(
  getPendingActionsSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      // Step 1: Verify ownership
      const [location] = await database
        .select({
          id: locations.id,
        })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(locations.id, input.locationId),
            eq(googleAccounts.profileId, user.id),
          ),
        )
        .limit(1);

      if (!location) {
        return [];
      }

      // Step 2: Fetch pending actions
      const pendingActions = await database
        .select({
          id: agentActions.id,
          actionType: agentActions.actionType,
          actionData: agentActions.actionData,
          reasoning: agentActions.reasoning,
          createdAt: agentActions.createdAt,
        })
        .from(agentActions)
        .where(
          and(
            eq(agentActions.locationId, input.locationId),
            eq(agentActions.status, "pending_approval"),
          ),
        )
        .orderBy(desc(agentActions.createdAt))
        .limit(input.limit);

      return pendingActions;
    } catch (error) {
      console.error("[getPendingActionsAction] Failed", {
        requestId,
        locationId: input.locationId,
        error,
      });
      return [];
    }
  },
);
