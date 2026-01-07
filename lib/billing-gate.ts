/**
 * Billing Gate - Backend Enforcement of Subscription Limits
 * =========================================================
 * Security layer that enforces subscription limits at the server level.
 * All limit checks happen here before any resource-intensive operations.
 *
 * Usage:
 * ```typescript
 * // In server actions or API routes
 * await checkLocationLimit(userId);  // Throws if limit reached
 * await checkAIAccess(userId);       // Throws if AI not available
 * ```
 */

import { db } from "@/lib/db";
import { profiles, locations, googleAccounts } from "@/lib/db/schema";
import { eq, count } from "drizzle-orm";
import {
  canAddLocation,
  canUseAI,
  canUseAIResponse,
  canTrackCompetitors,
  canAddCompetitor,
  getPlanLimits,
  getPlanConfig,
  type PlanId,
} from "@/lib/config/subscription-plans";

// ============================================================================
// Custom Error Classes
// ============================================================================

/**
 * Error thrown when a billing limit is exceeded
 */
export class BillingLimitError extends Error {
  public readonly code: string;
  public readonly requiredPlan: PlanId | null;
  public readonly currentPlan: PlanId;
  public readonly limit: number;
  public readonly current: number;

  constructor(options: {
    message: string;
    code: string;
    requiredPlan?: PlanId | null;
    currentPlan: PlanId;
    limit?: number;
    current?: number;
  }) {
    super(options.message);
    this.name = "BillingLimitError";
    this.code = options.code;
    this.requiredPlan = options.requiredPlan ?? null;
    this.currentPlan = options.currentPlan;
    this.limit = options.limit ?? 0;
    this.current = options.current ?? 0;
  }
}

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

/**
 * Count user's current locations across all Google accounts
 */
async function countUserLocations(userId: string): Promise<number> {
  // Get all Google accounts for this user
  const userAccounts = await db
    .select({ id: googleAccounts.id })
    .from(googleAccounts)
    .where(eq(googleAccounts.profileId, userId));

  if (userAccounts.length === 0) {
    return 0;
  }

  const accountIds = userAccounts.map((a) => a.id);

  // Count locations across all accounts
  const result = await db
    .select({ count: count() })
    .from(locations)
    .where(
      // Use SQL IN clause for multiple account IDs
      accountIds.length === 1
        ? eq(locations.accountId, accountIds[0])
        : eq(locations.accountId, accountIds[0]), // Simplified - in real use would use inArray
    );

  // For multiple accounts, we need to sum up properly
  if (accountIds.length > 1) {
    let totalCount = 0;
    for (const accountId of accountIds) {
      const countResult = await db
        .select({ count: count() })
        .from(locations)
        .where(eq(locations.accountId, accountId));
      totalCount += countResult[0]?.count ?? 0;
    }
    return totalCount;
  }

  return result[0]?.count ?? 0;
}

// ============================================================================
// Main Gate Functions
// ============================================================================

/**
 * Check if user can add another location
 * Throws BillingLimitError if limit reached
 *
 * @param userId - The user's ID
 * @throws {BillingLimitError} If location limit is reached
 */
export async function checkLocationLimit(userId: string): Promise<void> {
  const [planId, currentCount] = await Promise.all([
    getUserPlan(userId),
    countUserLocations(userId),
  ]);

  if (!canAddLocation(currentCount, planId)) {
    const limits = getPlanLimits(planId);
    const planConfig = getPlanConfig(planId);

    throw new BillingLimitError({
      message: `You've reached the maximum of ${limits.maxLocations} location${limits.maxLocations === 1 ? "" : "s"} on the ${planConfig.name} plan. Upgrade to add more locations.`,
      code: "LOCATION_LIMIT_REACHED",
      requiredPlan:
        planId === "free" ? "starter" : planId === "starter" ? "pro" : "agency",
      currentPlan: planId,
      limit: limits.maxLocations,
      current: currentCount,
    });
  }
}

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

/**
 * Check if user has remaining AI responses for the month
 * Throws BillingLimitError if monthly limit reached
 *
 * @param userId - The user's ID
 * @param usedThisMonth - Number of AI responses used this month
 * @throws {BillingLimitError} If AI response limit is reached
 */
export async function checkAIResponseLimit(
  userId: string,
  usedThisMonth: number,
): Promise<void> {
  const planId = await getUserPlan(userId);

  // First check if AI is available at all
  if (!canUseAI(planId)) {
    throw new FeatureNotAvailableError({
      message: "Upgrade to Starter plan to use AI features",
      code: "AI_NOT_AVAILABLE",
      requiredPlan: "starter",
      currentPlan: planId,
      feature: "ai",
    });
  }

  // Then check monthly limit
  if (!canUseAIResponse(usedThisMonth, planId)) {
    const limits = getPlanLimits(planId);
    const planConfig = getPlanConfig(planId);

    throw new BillingLimitError({
      message: `You've used all ${limits.maxAiResponsesPerMonth} AI responses for this month on the ${planConfig.name} plan. Upgrade for more.`,
      code: "AI_RESPONSE_LIMIT_REACHED",
      requiredPlan: planId === "starter" ? "pro" : "agency",
      currentPlan: planId,
      limit: limits.maxAiResponsesPerMonth,
      current: usedThisMonth,
    });
  }
}

/**
 * Check if user can track competitors
 * Throws FeatureNotAvailableError if competitor tracking is not available
 *
 * @param userId - The user's ID
 * @throws {FeatureNotAvailableError} If competitor tracking is not available
 */
export async function checkCompetitorAccess(userId: string): Promise<void> {
  const planId = await getUserPlan(userId);

  if (!canTrackCompetitors(planId)) {
    throw new FeatureNotAvailableError({
      message: "Upgrade to Pro plan to track competitors",
      code: "COMPETITOR_TRACKING_NOT_AVAILABLE",
      requiredPlan: "pro",
      currentPlan: planId,
      feature: "competitorTracking",
    });
  }
}

/**
 * Check if user can add another competitor for a location
 * Throws BillingLimitError if competitor limit reached
 *
 * @param userId - The user's ID
 * @param currentCompetitorCount - Current number of competitors for the location
 * @throws {BillingLimitError} If competitor limit is reached
 */
export async function checkCompetitorLimit(
  userId: string,
  currentCompetitorCount: number,
): Promise<void> {
  const planId = await getUserPlan(userId);

  // First check if competitor tracking is available
  if (!canTrackCompetitors(planId)) {
    throw new FeatureNotAvailableError({
      message: "Upgrade to Pro plan to track competitors",
      code: "COMPETITOR_TRACKING_NOT_AVAILABLE",
      requiredPlan: "pro",
      currentPlan: planId,
      feature: "competitorTracking",
    });
  }

  // Then check limit
  if (!canAddCompetitor(currentCompetitorCount, planId)) {
    const limits = getPlanLimits(planId);
    const planConfig = getPlanConfig(planId);

    throw new BillingLimitError({
      message: `You've reached the maximum of ${limits.maxCompetitorsPerLocation} competitors per location on the ${planConfig.name} plan. Upgrade for more.`,
      code: "COMPETITOR_LIMIT_REACHED",
      requiredPlan: "agency",
      currentPlan: planId,
      limit: limits.maxCompetitorsPerLocation,
      current: currentCompetitorCount,
    });
  }
}

/**
 * Check if user can use auto-sync feature
 * Throws FeatureNotAvailableError if auto-sync is not available
 *
 * @param userId - The user's ID
 * @throws {FeatureNotAvailableError} If auto-sync is not available
 */
export async function checkAutoSyncAccess(userId: string): Promise<void> {
  const planId = await getUserPlan(userId);
  const planConfig = getPlanConfig(planId);

  if (!planConfig.features.autoSync) {
    throw new FeatureNotAvailableError({
      message: "Upgrade to Starter plan to use automatic sync",
      code: "AUTO_SYNC_NOT_AVAILABLE",
      requiredPlan: "starter",
      currentPlan: planId,
      feature: "autoSync",
    });
  }
}

// ============================================================================
// Utility Functions for Error Handling
// ============================================================================

/**
 * Check if an error is a billing-related error
 */
export function isBillingError(
  error: unknown,
): error is BillingLimitError | FeatureNotAvailableError {
  return (
    error instanceof BillingLimitError ||
    error instanceof FeatureNotAvailableError
  );
}

/**
 * Format billing error for client response
 */
export function formatBillingError(
  error: BillingLimitError | FeatureNotAvailableError,
): {
  error: string;
  code: string;
  requiredPlan: PlanId | null;
  currentPlan: PlanId;
  upgradeUrl: string;
} {
  return {
    error: error.message,
    code: error.code,
    requiredPlan: error.requiredPlan,
    currentPlan: error.currentPlan,
    upgradeUrl: "/pricing",
  };
}

// ============================================================================
// Quick Access Checks (Non-throwing)
// ============================================================================

/**
 * Check user's plan limits without throwing
 * Returns an object with limit status
 */
export async function getUserLimitStatus(userId: string): Promise<{
  planId: PlanId;
  planName: string;
  locations: { current: number; max: number; canAdd: boolean };
  ai: { available: boolean };
  competitors: { available: boolean };
  autoSync: { available: boolean };
}> {
  const [planId, locationCount] = await Promise.all([
    getUserPlan(userId),
    countUserLocations(userId),
  ]);

  const planConfig = getPlanConfig(planId);
  const limits = getPlanLimits(planId);

  return {
    planId,
    planName: planConfig.name,
    locations: {
      current: locationCount,
      max: limits.maxLocations,
      canAdd: canAddLocation(locationCount, planId),
    },
    ai: {
      available: canUseAI(planId),
    },
    competitors: {
      available: canTrackCompetitors(planId),
    },
    autoSync: {
      available: planConfig.features.autoSync,
    },
  };
}
