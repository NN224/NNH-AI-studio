/**
 * Subscription Plans Configuration
 * ================================
 * Single source of truth for plans, quotas, feature flags and Pro per-location pricing.
 *
 * The DB enum `subscription_tier` keeps `free | starter | pro | agency`. `starter` is a
 * legacy value and is treated exactly like `pro` (see `normalizePlan`).
 */

// ============================================================================
// Type Definitions
// ============================================================================

/** Raw DB enum values for `subscription_tier` */
export type PlanId = "free" | "starter" | "pro" | "agency";

/** Plans the app actually reasons about */
export type EffectivePlan = "free" | "pro" | "agency";

export type BillingInterval = "month" | "year";

export interface PlanFeatures {
  /** Review analysis + manual AI reply drafts (true on every plan) */
  ai: boolean;
  /** Autopilot replies without approval */
  autoReply: boolean;
  dailyBrief: boolean;
  weeklyBrief: boolean;
  /** AI-generated post suggestions / regeneration */
  aiPosts: boolean;
  /** Embeddings-backed search + clustering */
  semanticSearch: boolean;
  descriptionOptimizer: boolean;
  /** Learn-from-edit */
  aiLearning: boolean;
  autoSync: boolean;
  bulkPosting: boolean;
  apiAccess: boolean;
  whiteLabel: boolean;
  prioritySupport: boolean;
}

export interface PlanQuotas {
  /** Pro holds a placeholder; resolve the real cap with `getMaxLocations()` */
  maxLocations: number;
  aiRepliesPerMonth: number;
  chatMessagesPerMonth: number;
  /** Assistant reports that call a model (review analysis); schema and audit do not count. */
  aiReportsPerMonth: number;
  postsPerMonth: number;
  aiPostWritesPerMonth: number;
  syncIntervalHours: number;
  maxTeamMembers: number;
  briefDraftsPerRun: number;
}

interface PlanConfig {
  id: EffectivePlan;
  name: string;
  description: string;
  /** Default Stripe price for this plan ("" when none). Prefer `STRIPE_PRICE_IDS`. */
  stripePriceId: string;
  /** Cents. Pro = first-location price; agency = 0 (custom) */
  priceMonthly: number;
  priceYearly: number;
  quotas: PlanQuotas;
  features: PlanFeatures;
  isPublic: boolean;
  sortOrder: number;
}

// ============================================================================
// Pricing & Stripe
// ============================================================================

export const PRO_PRICING = {
  firstLocationMonthly: 1900,
  additionalLocationMonthly: 1200,
  firstLocationYearly: 19000,
  additionalLocationYearly: 12000,
} as const;

function envValue(value: string | undefined): string {
  return value !== undefined && value !== null ? value.trim() : "";
}

export const STRIPE_PRICE_IDS: { proMonthly: string; proYearly: string } = {
  proMonthly: envValue(process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY),
  proYearly: envValue(process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_YEARLY),
};

const AGENCY_PRICE_ID: string = envValue(
  process.env.NEXT_PUBLIC_STRIPE_AGENCY_PRICE_ID,
);

const LEGACY_STRIPE_PRICE_IDS: string[] = [
  envValue(process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER),
  envValue(process.env.NEXT_PUBLIC_STRIPE_PRICE_GROWTH),
].filter((id) => id !== "");

/** Total Pro price in cents for a number of locations; locations < 1 → 0 */
export function calculateProPrice(
  locations: number,
  interval: BillingInterval,
): number {
  const count = Math.floor(locations);
  if (!Number.isFinite(count) || count < 1) return 0;
  const first =
    interval === "year"
      ? PRO_PRICING.firstLocationYearly
      : PRO_PRICING.firstLocationMonthly;
  const additional =
    interval === "year"
      ? PRO_PRICING.additionalLocationYearly
      : PRO_PRICING.additionalLocationMonthly;
  return first + (count - 1) * additional;
}

// ============================================================================
// Plan Configurations
// ============================================================================

const PAID_FEATURES: PlanFeatures = {
  ai: true,
  autoReply: true,
  dailyBrief: true,
  weeklyBrief: false,
  aiPosts: true,
  semanticSearch: true,
  descriptionOptimizer: true,
  aiLearning: true,
  autoSync: true,
  bulkPosting: true,
  apiAccess: false,
  whiteLabel: false,
  prioritySupport: true,
};

export const SUBSCRIPTION_PLANS: Record<EffectivePlan, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    description: "One location with review analysis and limited AI",
    stripePriceId: "",
    priceMonthly: 0,
    priceYearly: 0,
    quotas: {
      maxLocations: 1,
      aiRepliesPerMonth: 15,
      chatMessagesPerMonth: 20,
      aiReportsPerMonth: 2, // provisional, owner to confirm
      postsPerMonth: 5,
      aiPostWritesPerMonth: 5,
      syncIntervalHours: 24,
      maxTeamMembers: 1,
      briefDraftsPerRun: 3,
    },
    features: {
      ai: true,
      autoReply: false,
      dailyBrief: false,
      weeklyBrief: true,
      aiPosts: false,
      semanticSearch: false,
      descriptionOptimizer: false,
      aiLearning: false,
      autoSync: true,
      bulkPosting: false,
      apiAccess: false,
      whiteLabel: false,
      prioritySupport: false,
    },
    isPublic: true,
    sortOrder: 0,
  },

  pro: {
    id: "pro",
    name: "Pro",
    description: "Everything, unlimited, priced per location",
    stripePriceId: STRIPE_PRICE_IDS.proMonthly,
    priceMonthly: PRO_PRICING.firstLocationMonthly,
    priceYearly: PRO_PRICING.firstLocationYearly,
    quotas: {
      maxLocations: 1,
      aiRepliesPerMonth: Infinity,
      chatMessagesPerMonth: Infinity,
      aiReportsPerMonth: 30, // provisional, owner to confirm
      postsPerMonth: Infinity,
      aiPostWritesPerMonth: Infinity,
      syncIntervalHours: 1,
      maxTeamMembers: 3,
      briefDraftsPerRun: 5,
    },
    features: PAID_FEATURES,
    isPublic: true,
    sortOrder: 1,
  },

  agency: {
    id: "agency",
    name: "Agency",
    description: "10+ locations, white label and API",
    stripePriceId: AGENCY_PRICE_ID,
    priceMonthly: 0,
    priceYearly: 0,
    quotas: {
      maxLocations: Infinity,
      aiRepliesPerMonth: Infinity,
      chatMessagesPerMonth: Infinity,
      aiReportsPerMonth: Infinity, // provisional, owner to confirm
      postsPerMonth: Infinity,
      aiPostWritesPerMonth: Infinity,
      syncIntervalHours: 1,
      maxTeamMembers: Infinity,
      briefDraftsPerRun: 5,
    },
    features: { ...PAID_FEATURES, apiAccess: true, whiteLabel: true },
    isPublic: true,
    sortOrder: 2,
  },
};

// ============================================================================
// Helper Functions
// ============================================================================

/** "starter" → "pro"; unknown/null → "free" */
export function normalizePlan(tier: string | null | undefined): EffectivePlan {
  switch (tier) {
    case "pro":
    case "starter":
      return "pro";
    case "agency":
      return "agency";
    default:
      return "free";
  }
}

/** Pro monthly/yearly → pro; agency id → agency; any other legacy id → pro/month */
export function getPlanByStripePriceId(
  priceId: string,
): { plan: EffectivePlan; interval: BillingInterval } | null {
  const id = priceId.trim();
  if (id === "") return null;
  if (id === STRIPE_PRICE_IDS.proMonthly)
    return { plan: "pro", interval: "month" };
  if (id === STRIPE_PRICE_IDS.proYearly)
    return { plan: "pro", interval: "year" };
  if (id === AGENCY_PRICE_ID) return { plan: "agency", interval: "month" };
  if (LEGACY_STRIPE_PRICE_IDS.includes(id))
    return { plan: "pro", interval: "month" };
  return null;
}

export function getPlanConfig(tier: string | null | undefined): PlanConfig {
  return SUBSCRIPTION_PLANS[normalizePlan(tier)];
}

export function getPlanLimits(tier: string | null | undefined): PlanQuotas {
  return getPlanConfig(tier).quotas;
}

export function getPlanFeatures(tier: string | null | undefined): PlanFeatures {
  return getPlanConfig(tier).features;
}

/**
 * Location cap. Pro accounts pay per location (`paidLocations` mirrors the Stripe
 * quantity); legacy accounts with 0 keep their old caps: starter 1, pro 3.
 */
export function getMaxLocations(
  tier: string | null | undefined,
  paidLocations: number,
): number {
  const plan = normalizePlan(tier);
  if (plan === "free") return 1;
  if (plan === "agency") return Infinity;
  if (paidLocations > 0) return paidLocations;
  return tier === "starter" ? 1 : 3;
}

export function canAddLocation(
  currentCount: number,
  tier: string | null | undefined,
  paidLocations: number,
): boolean {
  return currentCount < getMaxLocations(tier, paidLocations);
}
