// app/actions/agent.ts
// Server Actions for Autonomous Agent Management
// Handles approval/rejection of agent actions (mutations only)

"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { revalidatePath } from "next/cache";
import { approveAction, rejectAction } from "@/lib/ai/autonomous";
import { inngest } from "@/lib/inngest/client";
import { agentActions, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

// ============================================================================
// Zod Schemas
// ============================================================================

const approveActionSchema = z.object({
  actionId: z.string().uuid("Invalid action ID"),
  modifications: z
    .record(z.string(), z.unknown())
    .optional()
    .describe("Optional modifications to action data before approval"),
});

const rejectActionSchema = z.object({
  actionId: z.string().uuid("Invalid action ID"),
  reason: z.string().max(500, "Reason is too long").optional(),
});

// ============================================================================
// Safe Actions (Mutations Only)
// ============================================================================

/**
 * Approve an agent action
 *
 * Flow:
 * 1. Verify ownership (User → GoogleAccount → Location → AgentAction)
 * 2. Update action status to "approved" using approveAction from lib/ai/autonomous
 * 3. If action doesn't require approval, trigger immediate execution via Inngest
 * 4. Revalidate the agent dashboard path
 */
export const approveAgentAction = createSafeAction(
  approveActionSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;
    const startTime = Date.now();

    // Log action approval start
    if (process.env.NODE_ENV === "development") {
      console.warn("\n✏️ [Approve Agent Action] Starting", {
        requestId,
        userId: user.id,
        actionId: input.actionId,
      });
    }

    try {
      // Step 1: Get action and verify ownership
      const [action] = await database
        .select({
          id: agentActions.id,
          locationId: agentActions.locationId,
          actionType: agentActions.actionType,
          status: agentActions.status,
          requiresApproval: agentActions.requiresApproval,
          executedAt: agentActions.executedAt,
        })
        .from(agentActions)
        .innerJoin(locations, eq(agentActions.locationId, locations.id))
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(agentActions.id, input.actionId),
            eq(googleAccounts.profileId, user.id), // ✅ Ownership verification
          ),
        )
        .limit(1);

      if (!action) {
        console.error(
          "❌ [Approve Agent Action] Action not found or unauthorized",
          {
            actionId: input.actionId,
            userId: user.id,
          },
        );
        throw new Error("Action not found or access denied");
      }

      // Step 2: Check if action is already executed
      if (action.executedAt) {
        throw new Error("Action has already been executed");
      }

      // Step 3: Check if action is in pending_approval status
      if (action.status !== "pending_approval") {
        throw new Error(
          `Action is in ${action.status} status and cannot be approved`,
        );
      }

      // Step 4: Approve the action using approveAction from lib/ai/autonomous
      const approvedAction = await approveAction(
        input.actionId,
        user.id,
        input.modifications,
      );

      if (process.env.NODE_ENV === "development") {
        console.warn("✅ [Approve Agent Action] Action approved", {
          actionId: approvedAction.id,
          status: approvedAction.status,
          requiresApproval: approvedAction.requiresApproval,
        });
      }

      // Step 5: Trigger execution via Inngest (approved actions should be executed)
      await inngest.send({
        name: "app/autonomous.execute_action",
        data: {
          actionId: approvedAction.id,
          actionType: approvedAction.actionType,
          locationId: approvedAction.locationId,
        },
      });

      if (process.env.NODE_ENV === "development") {
        console.warn("🚀 [Approve Agent Action] Execution triggered", {
          actionId: approvedAction.id,
        });
      }

      // Step 6: Revalidate the agent dashboard path
      revalidatePath(`/dashboard/locations/${action.locationId}/agent`);

      if (process.env.NODE_ENV === "development") {
        console.warn("✅ [Approve Agent Action] Success", {
          duration: `${Date.now() - startTime}ms`,
          actionId: approvedAction.id,
        });
      }

      return {
        success: true,
        action: {
          id: approvedAction.id,
          type: approvedAction.actionType,
          status: approvedAction.status,
        },
        message: "Action approved and queued for execution",
      };
    } catch (error) {
      console.error("❌ [Approve Agent Action] Failed", {
        requestId,
        userId: user.id,
        actionId: input.actionId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Reject an agent action
 *
 * Flow:
 * 1. Verify ownership (User → GoogleAccount → Location → AgentAction)
 * 2. Update action status to "rejected" using rejectAction from lib/ai/autonomous
 * 3. Revalidate the agent dashboard path
 */
export const rejectAgentAction = createSafeAction(
  rejectActionSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;
    const startTime = Date.now();

    // Log action rejection start
    if (process.env.NODE_ENV === "development") {
      console.warn("\n✏️ [Reject Agent Action] Starting", {
        requestId,
        userId: user.id,
        actionId: input.actionId,
      });
    }

    try {
      // Step 1: Get action and verify ownership
      const [action] = await database
        .select({
          id: agentActions.id,
          locationId: agentActions.locationId,
          status: agentActions.status,
          executedAt: agentActions.executedAt,
        })
        .from(agentActions)
        .innerJoin(locations, eq(agentActions.locationId, locations.id))
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(agentActions.id, input.actionId),
            eq(googleAccounts.profileId, user.id), // ✅ Ownership verification
          ),
        )
        .limit(1);

      if (!action) {
        console.error(
          "❌ [Reject Agent Action] Action not found or unauthorized",
          {
            actionId: input.actionId,
            userId: user.id,
          },
        );
        throw new Error("Action not found or access denied");
      }

      // Step 2: Check if action is already executed
      if (action.executedAt) {
        throw new Error(
          "Action has already been executed and cannot be rejected",
        );
      }

      // Step 3: Check if action is in pending_approval status
      if (action.status !== "pending_approval") {
        throw new Error(
          `Action is in ${action.status} status and cannot be rejected`,
        );
      }

      // Step 4: Reject the action using rejectAction from lib/ai/autonomous
      // rejectAction now accepts reason parameter and sets userFeedback and decidedBy
      const rejectedAction = await rejectAction(
        input.actionId,
        user.id,
        input.reason,
      );

      if (process.env.NODE_ENV === "development") {
        console.warn("✅ [Reject Agent Action] Action rejected", {
          actionId: rejectedAction.id,
          status: rejectedAction.status,
          hasReason: !!input.reason,
        });
      }

      // Step 6: Revalidate the agent dashboard path
      revalidatePath(`/dashboard/locations/${action.locationId}/agent`);

      if (process.env.NODE_ENV === "development") {
        console.warn("✅ [Reject Agent Action] Success", {
          duration: `${Date.now() - startTime}ms`,
          actionId: rejectedAction.id,
        });
      }

      return {
        success: true,
        action: {
          id: rejectedAction.id,
          status: rejectedAction.status,
        },
      };
    } catch (error) {
      console.error("❌ [Reject Agent Action] Failed", {
        requestId,
        userId: user.id,
        actionId: input.actionId,
        error,
      });
      throw error;
    }
  },
);
