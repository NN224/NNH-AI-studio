// app/actions/improvement-plans.ts
"use server";

import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { improvementPlans } from "@/lib/db/schema";

// =============================================================================
// SCHEMAS
// =============================================================================

const getImprovementPlanSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  topic: z.string().min(1, "Topic is required"),
});

const updateImprovementPlanSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  topic: z.string().min(1, "Topic is required"),
  completedSteps: z.array(z.string()),
});

// =============================================================================
// ACTIONS
// =============================================================================

/**
 * Get improvement plan progress for a specific topic
 */
export const getImprovementPlanAction = createSafeAction(
  getImprovementPlanSchema,
  async (input, ctx) => {
    // Verify location ownership
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if ((isOwner ?? false) !== true) {
      throw new Error("You don't have access to this location");
    }

    // Find existing plan for this topic
    const [plan] = await db
      .select({
        id: improvementPlans.id,
        topic: improvementPlans.topic,
        completedSteps: improvementPlans.completedSteps,
        updatedAt: improvementPlans.updatedAt,
      })
      .from(improvementPlans)
      .where(
        and(
          eq(improvementPlans.locationId, input.locationId),
          eq(improvementPlans.topic, input.topic),
        ),
      )
      .limit(1);

    if (plan === undefined || plan === null) {
      return {
        exists: false,
        completedSteps: [] as string[],
      };
    }

    return {
      exists: true,
      id: plan.id,
      completedSteps: (plan.completedSteps as string[]) ?? [],
      updatedAt: plan.updatedAt,
    };
  },
);

/**
 * Update improvement plan progress (upsert)
 */
export const updateImprovementPlanAction = createSafeAction(
  updateImprovementPlanSchema,
  async (input, ctx) => {
    // Verify location ownership
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if ((isOwner ?? false) !== true) {
      throw new Error("You don't have access to this location");
    }

    // Check if plan already exists
    const [existingPlan] = await db
      .select({ id: improvementPlans.id })
      .from(improvementPlans)
      .where(
        and(
          eq(improvementPlans.locationId, input.locationId),
          eq(improvementPlans.topic, input.topic),
        ),
      )
      .limit(1);

    if (existingPlan !== undefined && existingPlan !== null) {
      // Update existing plan
      await db
        .update(improvementPlans)
        .set({
          completedSteps: input.completedSteps,
          updatedAt: new Date(),
        })
        .where(eq(improvementPlans.id, existingPlan.id));

      return {
        success: true,
        id: existingPlan.id,
        isNew: false,
      };
    } else {
      // Create new plan
      const [newPlan] = await db
        .insert(improvementPlans)
        .values({
          locationId: input.locationId,
          topic: input.topic,
          completedSteps: input.completedSteps,
        })
        .returning({ id: improvementPlans.id });

      return {
        success: true,
        id: newPlan.id,
        isNew: true,
      };
    }
  },
);
