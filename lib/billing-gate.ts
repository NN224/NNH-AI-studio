/**
 * Billing Gate - Backend Enforcement of Subscription Limits
 * =========================================================
 * Server-side checks that run before any resource-intensive operation.
 *
 * Usage:
 * ```typescript
 * await assertFeature(userId, "autoReply");          // Throws FeatureNotAvailableError
 * await assertQuota(userId, "aiRepliesPerMonth");    // Throws QuotaExceededError
 * ```
 */

import {
  getEntitlementsForProfile,
  type Entitlements,
  type QuotaKey,
} from "@/app/data/subscription";
import type {
  EffectivePlan,
  PlanFeatures,
} from "@/lib/config/subscription-plans";

/**
 * Error thrown when a feature is not available on the user's plan
 */
export class FeatureNotAvailableError extends Error {
  public readonly code = "UPGRADE_REQUIRED" as const;
  public readonly feature: keyof PlanFeatures;
  public readonly requiredPlan = "pro" as const;
  public readonly currentPlan: EffectivePlan;

  constructor(options: {
    feature: keyof PlanFeatures;
    currentPlan: EffectivePlan;
    message?: string;
  }) {
    super(options.message ?? "This feature is available on the Pro plan.");
    this.name = "FeatureNotAvailableError";
    this.feature = options.feature;
    this.currentPlan = options.currentPlan;
  }
}

/**
 * Error thrown when a monthly quota is used up
 */
export class QuotaExceededError extends Error {
  public readonly code = "QUOTA_EXCEEDED" as const;
  public readonly quota: QuotaKey;
  public readonly limit: number;
  public readonly used: number;
  public readonly requiredPlan = "pro" as const;
  public readonly currentPlan: EffectivePlan;

  constructor(options: {
    quota: QuotaKey;
    limit: number;
    used: number;
    currentPlan: EffectivePlan;
  }) {
    super(
      `You have used ${options.used} of ${options.limit} this month. Upgrade to Pro for unlimited.`,
    );
    this.name = "QuotaExceededError";
    this.quota = options.quota;
    this.limit = options.limit;
    this.used = options.used;
    this.currentPlan = options.currentPlan;
  }
}

export async function assertFeature(
  userId: string,
  feature: keyof PlanFeatures,
): Promise<Entitlements> {
  const entitlements = await getEntitlementsForProfile(userId);

  if (!entitlements.features[feature]) {
    throw new FeatureNotAvailableError({
      feature,
      currentPlan: entitlements.plan,
    });
  }

  return entitlements;
}

export async function assertQuota(
  userIdOrUser: string | { id: string },
  quota: QuotaKey,
): Promise<Entitlements> {
  const userId =
    typeof userIdOrUser === "string" ? userIdOrUser : userIdOrUser.id;
  const entitlements = await getEntitlementsForProfile(userId);

  if (entitlements.remaining[quota] <= 0) {
    throw new QuotaExceededError({
      quota,
      limit: entitlements.quotas[quota],
      used: entitlements.usage[quota],
      currentPlan: entitlements.plan,
    });
  }

  return entitlements;
}

/** @deprecated use assertFeature(userId, "ai") */
export async function checkAIAccess(userId: string): Promise<void> {
  await assertFeature(userId, "ai");
}
