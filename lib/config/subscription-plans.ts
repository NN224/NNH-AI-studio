/**
 * Subscription Plans Configuration
 * ================================
 * Central configuration for tiered pricing strategy.
 * This file is the "Brain" of all subscription limit logic.
 *
 * Usage:
 * - Import helpers to check user permissions
 * - Use plan IDs that match the `subscriptionTier` enum in the database
 */

/** Helper to use env var or fallback (satisfies strict-boolean-expressions) */
function envOr(value: string | undefined, fallback: string): string {
  return value !== undefined && value !== null && value !== ""
    ? value
    : fallback;
}

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * Plan identifiers - must match database `subscription_tier` enum
 */
export type PlanId = "free" | "starter" | "pro" | "agency";

/**
 * Feature flags for each plan
 */
export interface PlanFeatures {
  /** AI-powered review responses */
  ai: boolean;
  /** Automatic Google Business sync */
  autoSync: boolean;
  /** Competitor tracking */
  competitorTracking: boolean;
  /** Bulk post scheduling */
  bulkPosting: boolean;
  /** API access */
  apiAccess: boolean;
  /** White-label reports */
  whiteLabel: boolean;
  /** Priority support */
  prioritySupport: boolean;
}

/**
 * Quota limits for each plan
 */
export interface PlanQuotas {
  /** Maximum number of locations */
  maxLocations: number;
  /** Maximum AI responses per month */
  maxAiResponsesPerMonth: number;
  /** Maximum competitors to track per location */
  maxCompetitorsPerLocation: number;
  /** Maximum team members */
  maxTeamMembers: number;
  /** Maximum posts per month */
  maxPostsPerMonth: number;
  /** Rank tracking frequency in hours (24 = daily, 168 = weekly) */
  rankTrackingIntervalHours: number;
}

/**
 * Complete plan configuration
 */
export interface PlanConfig {
  /** Plan identifier */
  id: PlanId;
  /** Display name */
  name: string;
  /** Plan description */
  description: string;
  /** Stripe Price ID (empty for free tier) */
  stripePriceId: string;
  /** Monthly price in cents (0 for free) */
  priceMonthly: number;
  /** Yearly price in cents (0 for free) */
  priceYearly: number;
  /** Quota limits */
  quotas: PlanQuotas;
  /** Feature flags */
  features: PlanFeatures;
  /** Whether this plan is visible on pricing page */
  isPublic: boolean;
  /** Sort order for display */
  sortOrder: number;
}

// ============================================================================
// Plan Configurations
// ============================================================================

/**
 * Subscription Plans Registry
 * All plan configurations in one place
 */
export const SUBSCRIPTION_PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    description: "Basic access with limited features",
    stripePriceId: "",
    priceMonthly: 0,
    priceYearly: 0,
    quotas: {
      maxLocations: 1,
      maxAiResponsesPerMonth: 0, // No AI for free tier
      maxCompetitorsPerLocation: 0,
      maxTeamMembers: 1,
      maxPostsPerMonth: 5,
      rankTrackingIntervalHours: 168, // Weekly
    },
    features: {
      ai: false,
      autoSync: false,
      competitorTracking: false,
      bulkPosting: false,
      apiAccess: false,
      whiteLabel: false,
      prioritySupport: false,
    },
    isPublic: false,
    sortOrder: 0,
  },

  starter: {
    id: "starter",
    name: "Starter",
    description: "Automate your single location with powerful AI",
    stripePriceId: envOr(
      process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER,
      "price_starter_placeholder",
    ),
    priceMonthly: 1900, // $19
    priceYearly: 19000, // ~$15.83/mo * 12
    quotas: {
      maxLocations: 1,
      maxAiResponsesPerMonth: Infinity, // Unlimited AI replies
      maxCompetitorsPerLocation: 0,
      maxTeamMembers: 1,
      maxPostsPerMonth: 30,
      rankTrackingIntervalHours: 24, // Daily
    },
    features: {
      ai: true,
      autoSync: true,
      competitorTracking: false,
      bulkPosting: false,
      apiAccess: false,
      whiteLabel: false,
      prioritySupport: false,
    },
    isPublic: true,
    sortOrder: 1,
  },

  pro: {
    id: "pro",
    name: "Growth",
    description: "Best value for growing businesses. Maximize your visibility.",
    stripePriceId: envOr(
      process.env.NEXT_PUBLIC_STRIPE_PRICE_GROWTH,
      "price_growth_placeholder",
    ),
    priceMonthly: 4900, // $49
    priceYearly: 49000, // ~$40.83/mo * 12
    quotas: {
      maxLocations: 3,
      maxAiResponsesPerMonth: Infinity, // Unlimited AI replies
      maxCompetitorsPerLocation: 5,
      maxTeamMembers: 3,
      maxPostsPerMonth: Infinity, // Unlimited posts
      rankTrackingIntervalHours: 1, // Real-time (hourly)
    },
    features: {
      ai: true,
      autoSync: true,
      competitorTracking: true,
      bulkPosting: true,
      apiAccess: false,
      whiteLabel: false,
      prioritySupport: true,
    },
    isPublic: true,
    sortOrder: 2,
  },

  agency: {
    id: "agency",
    name: "Agency",
    description: "For agencies managing multiple clients",
    stripePriceId: envOr(
      process.env.NEXT_PUBLIC_STRIPE_AGENCY_PRICE_ID,
      "price_agency_placeholder",
    ),
    priceMonthly: 0, // Custom pricing
    priceYearly: 0,
    quotas: {
      maxLocations: Infinity,
      maxAiResponsesPerMonth: Infinity,
      maxCompetitorsPerLocation: Infinity,
      maxTeamMembers: Infinity,
      maxPostsPerMonth: Infinity,
      rankTrackingIntervalHours: 1, // Real-time (hourly)
    },
    features: {
      ai: true,
      autoSync: true,
      competitorTracking: true,
      bulkPosting: true,
      apiAccess: true,
      whiteLabel: true,
      prioritySupport: true,
    },
    isPublic: true,
    sortOrder: 3,
  },
} as const;

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get plan configuration by ID
 * Falls back to free plan if invalid ID provided
 */
export function getPlanConfig(planId: string): PlanConfig {
  const plan = SUBSCRIPTION_PLANS[planId as PlanId];
  return plan ?? SUBSCRIPTION_PLANS.free;
}

/**
 * Get quota limits for a plan
 */
export function getPlanLimits(planId: string): PlanQuotas {
  return getPlanConfig(planId).quotas;
}

/**
 * Get feature flags for a plan
 */
export function getPlanFeatures(planId: string): PlanFeatures {
  return getPlanConfig(planId).features;
}

/**
 * Check if user can add another location
 */
export function canAddLocation(currentCount: number, planId: string): boolean {
  const limits = getPlanLimits(planId);
  return currentCount < limits.maxLocations;
}

/**
 * Get remaining location slots
 */
export function getRemainingLocations(
  currentCount: number,
  planId: string,
): number {
  const limits = getPlanLimits(planId);
  if (limits.maxLocations === Infinity) return Infinity;
  return Math.max(0, limits.maxLocations - currentCount);
}

/**
 * Check if user can use AI features
 */
export function canUseAI(planId: string): boolean {
  return getPlanFeatures(planId).ai;
}

/**
 * Check if user has remaining AI responses this month
 */
export function canUseAIResponse(
  usedThisMonth: number,
  planId: string,
): boolean {
  if (!canUseAI(planId)) return false;
  const limits = getPlanLimits(planId);
  return usedThisMonth < limits.maxAiResponsesPerMonth;
}

/**
 * Get remaining AI responses for the month
 */
export function getRemainingAIResponses(
  usedThisMonth: number,
  planId: string,
): number {
  if (!canUseAI(planId)) return 0;
  const limits = getPlanLimits(planId);
  if (limits.maxAiResponsesPerMonth === Infinity) return Infinity;
  return Math.max(0, limits.maxAiResponsesPerMonth - usedThisMonth);
}

/**
 * Check if user can use auto-sync feature
 */
export function canUseAutoSync(planId: string): boolean {
  return getPlanFeatures(planId).autoSync;
}

/**
 * Check if user can track competitors
 */
export function canTrackCompetitors(planId: string): boolean {
  return getPlanFeatures(planId).competitorTracking;
}

/**
 * Check if user can add another competitor for a location
 */
export function canAddCompetitor(
  currentCount: number,
  planId: string,
): boolean {
  if (!canTrackCompetitors(planId)) return false;
  const limits = getPlanLimits(planId);
  return currentCount < limits.maxCompetitorsPerLocation;
}

/**
 * Check if user can use bulk posting
 */
export function canUseBulkPosting(planId: string): boolean {
  return getPlanFeatures(planId).bulkPosting;
}

/**
 * Check if user can access API
 */
export function canAccessAPI(planId: string): boolean {
  return getPlanFeatures(planId).apiAccess;
}

/**
 * Check if user has white-label access
 */
export function canUseWhiteLabel(planId: string): boolean {
  return getPlanFeatures(planId).whiteLabel;
}

/**
 * Check if a specific feature is available for a plan
 */
export function hasFeature(
  planId: string,
  feature: keyof PlanFeatures,
): boolean {
  return getPlanFeatures(planId)[feature];
}

/**
 * Compare two plans - returns positive if planA > planB
 */
export function comparePlans(planIdA: string, planIdB: string): number {
  const planA = getPlanConfig(planIdA);
  const planB = getPlanConfig(planIdB);
  return planA.sortOrder - planB.sortOrder;
}

/**
 * Check if user needs to upgrade to access a feature
 */
export function needsUpgradeFor(
  currentPlanId: string,
  feature: keyof PlanFeatures,
): PlanId | null {
  if (hasFeature(currentPlanId, feature)) return null;

  // Find the lowest tier plan that has this feature
  const planOrder: PlanId[] = ["free", "starter", "pro", "agency"];

  for (const planId of planOrder) {
    if (hasFeature(planId, feature)) {
      return planId;
    }
  }

  return null;
}

/**
 * Get all public plans for display on pricing page
 */
export function getPublicPlans(): PlanConfig[] {
  return Object.values(SUBSCRIPTION_PLANS)
    .filter((plan) => plan.isPublic)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Get Stripe Price ID for a plan
 */
export function getStripePriceId(planId: string): string {
  return getPlanConfig(planId).stripePriceId;
}

/**
 * Find plan by Stripe Price ID
 */
export function getPlanByStripePriceId(priceId: string): PlanConfig | null {
  const plan = Object.values(SUBSCRIPTION_PLANS).find(
    (p) => p.stripePriceId === priceId,
  );
  return plan ?? null;
}

// ============================================================================
// Type Guards
// ============================================================================

/**
 * Check if a string is a valid Plan ID
 */
export function isValidPlanId(planId: string): planId is PlanId {
  return planId in SUBSCRIPTION_PLANS;
}

// ============================================================================
// Usage Tracking Types (for integration with database)
// ============================================================================

export interface UsageStats {
  locationsCount: number;
  aiResponsesThisMonth: number;
  competitorsCount: number;
  teamMembersCount: number;
  postsThisMonth: number;
}

/**
 * Check all limits against current usage
 */
export function checkAllLimits(
  planId: string,
  usage: UsageStats,
): {
  locations: { allowed: boolean; remaining: number };
  aiResponses: { allowed: boolean; remaining: number };
  competitors: { allowed: boolean; remaining: number };
  teamMembers: { allowed: boolean; remaining: number };
  posts: { allowed: boolean; remaining: number };
} {
  const limits = getPlanLimits(planId);

  return {
    locations: {
      allowed: usage.locationsCount < limits.maxLocations,
      remaining:
        limits.maxLocations === Infinity
          ? Infinity
          : Math.max(0, limits.maxLocations - usage.locationsCount),
    },
    aiResponses: {
      allowed:
        canUseAI(planId) &&
        usage.aiResponsesThisMonth < limits.maxAiResponsesPerMonth,
      remaining: !canUseAI(planId)
        ? 0
        : limits.maxAiResponsesPerMonth === Infinity
          ? Infinity
          : Math.max(
              0,
              limits.maxAiResponsesPerMonth - usage.aiResponsesThisMonth,
            ),
    },
    competitors: {
      allowed:
        canTrackCompetitors(planId) &&
        usage.competitorsCount < limits.maxCompetitorsPerLocation,
      remaining: !canTrackCompetitors(planId)
        ? 0
        : limits.maxCompetitorsPerLocation === Infinity
          ? Infinity
          : Math.max(
              0,
              limits.maxCompetitorsPerLocation - usage.competitorsCount,
            ),
    },
    teamMembers: {
      allowed: usage.teamMembersCount < limits.maxTeamMembers,
      remaining:
        limits.maxTeamMembers === Infinity
          ? Infinity
          : Math.max(0, limits.maxTeamMembers - usage.teamMembersCount),
    },
    posts: {
      allowed: usage.postsThisMonth < limits.maxPostsPerMonth,
      remaining:
        limits.maxPostsPerMonth === Infinity
          ? Infinity
          : Math.max(0, limits.maxPostsPerMonth - usage.postsThisMonth),
    },
  };
}
