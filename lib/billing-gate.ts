/**
 * Billing Gate - Backend Enforcement of Subscription Limits
 * =========================================================
 * Security layer that enforces subscription limits at the server level.
 * All limit checks happen here before any resource-intensive operations.
 *
 * Usage:
 * ```typescript
 * // In server actions or API routes
 * await checkAIAccess(userId);       // Throws if AI not available
 * ```
 */

import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { canUseAI, type PlanId } from "@/lib/config/subscription-plans";

// ============================================================================
// Custom Error Classes
// ============================================================================

/**
 * Error thrown when a feature is not available on user's plan
 */
export class FeatureNotAvailableError extends Error {
  public readonly code: string;
  public readonly requiredPlan: PlanId;
  public readonly currentPlan: PlanId;
  public readonly feature: string;

  constructor(options: {
    message: string;
    code: string;
    requiredPlan: PlanId;
    currentPlan: PlanId;
    feature: string;
  }) {
    super(options.message);
    this.name = "FeatureNotAvailableError";
    this.code = options.code;
    this.requiredPlan = options.requiredPlan;
    this.currentPlan = options.currentPlan;
    this.feature = options.feature;
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get user's current subscription tier from database
 */
async function getUserPlan(userId: string): Promise<PlanId> {
  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.id, userId),
    columns: {
      subscriptionTier: true,
    },
  });

  if (!profile) {
    throw new Error(`User profile not found: ${userId}`);
  }

  return profile.subscriptionTier as PlanId;
}

// ============================================================================
// Main Gate Functions
// ============================================================================

/**
 * Check if user has access to AI features
 * Throws FeatureNotAvailableError if AI is not available
 *
 * @param userId - The user's ID
 * @throws {FeatureNotAvailableError} If AI features are not available
 */
export async function checkAIAccess(userId: string): Promise<void> {
  const planId = await getUserPlan(userId);

  if (!canUseAI(planId)) {
    throw new FeatureNotAvailableError({
      message: "Upgrade to Starter plan to use AI features",
      code: "AI_NOT_AVAILABLE",
      requiredPlan: "starter",
      currentPlan: planId,
      feature: "ai",
    });
  }
}
