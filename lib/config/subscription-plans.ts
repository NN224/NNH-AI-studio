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
 * Check if user can use AI features
 */
export function canUseAI(planId: string): boolean {
  return getPlanFeatures(planId).ai;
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
