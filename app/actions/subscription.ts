"use server";

import { createSafeAction } from "@/lib/safe-action";
import { z } from "zod";
import {
  canUseAI,
  getPlanConfig,
  getPlanFeatures,
  type PlanId,
} from "@/lib/config/subscription-plans";

// ============================================================================
// Ownership Verification
// ============================================================================

/**
 * Verify user ownership (user-scoped resource)
 * Subscription data is user-scoped, so ownership is implicit via auth
 */
function verifyOwnership(userId: string): boolean {
  return Boolean(userId); // Auth is handled by createSafeAction
}

/**
 * Get user's subscription status and AI access
 */
export const getSubscriptionStatus = createSafeAction(
  z.object({}),
  async (_input, ctx) => {
    const { user, db } = ctx;

    // Verify ownership (user-scoped resource)
    if (!verifyOwnership(user.id)) {
      throw new Error("Unauthorized");
    }

    const { profiles } = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");

    // Get user's subscription tier
    const profile = await db.query.profiles.findFirst({
      where: eq(profiles.id, user.id),
      columns: {
        subscriptionTier: true,
      },
    });

    const planId = (profile?.subscriptionTier || "free") as PlanId;
    const planConfig = getPlanConfig(planId);
    const features = getPlanFeatures(planId);

    return {
      planId,
      planName: planConfig.name,
      canUseAI: canUseAI(planId),
      features: {
        ai: features.ai,
        autoSync: features.autoSync,
        competitorTracking: features.competitorTracking,
        bulkPosting: features.bulkPosting,
      },
      upgradeRequired: !features.ai,
      upgradeTo: !features.ai ? "starter" : null,
    };
  },
);
