// app/data/subscription.ts
// Data Access Layer for subscription tier, plan features, quotas and monthly usage.

import { eq, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth/cached-auth";
import {
  getMaxLocations,
  getPlanConfig,
  normalizePlan,
  type EffectivePlan,
  type PlanFeatures,
  type PlanId,
  type PlanQuotas,
} from "@/lib/config/subscription-plans";

export type QuotaKey =
  | "aiRepliesPerMonth"
  | "chatMessagesPerMonth"
  | "postsPerMonth"
  | "aiPostWritesPerMonth"
  | "aiReportsPerMonth";

export interface Entitlements {
  profileId: string;
  tier: PlanId;
  plan: EffectivePlan;
  paidLocations: number;
  maxLocations: number;
  features: PlanFeatures;
  quotas: PlanQuotas;
  usage: Record<QuotaKey, number>;
  remaining: Record<QuotaKey, number>;
}

const DEFAULT_TIER: PlanId = "free";

const QUOTA_KEYS: readonly QuotaKey[] = [
  "aiRepliesPerMonth",
  "chatMessagesPerMonth",
  "postsPerMonth",
  "aiPostWritesPerMonth",
  "aiReportsPerMonth",
];

const ZERO_USAGE: Record<QuotaKey, number> = {
  aiRepliesPerMonth: 0,
  chatMessagesPerMonth: 0,
  postsPerMonth: 0,
  aiPostWritesPerMonth: 0,
  aiReportsPerMonth: 0,
};

function buildEntitlements(
  profileId: string,
  tier: PlanId,
  paidLocations: number,
  usage: Record<QuotaKey, number>,
): Entitlements {
  const config = getPlanConfig(tier);
  const remaining = Object.fromEntries(
    QUOTA_KEYS.map((key) => [
      key,
      Math.max(0, config.quotas[key] - usage[key]),
    ]),
  ) as Record<QuotaKey, number>;

  return {
    profileId,
    tier,
    plan: normalizePlan(tier),
    paidLocations,
    maxLocations: getMaxLocations(tier, paidLocations),
    features: config.features,
    quotas: config.quotas,
    usage,
    remaining,
  };
}

/**
 * Plain async (no React cache) so Inngest jobs and webhooks can call it.
 * Tier, paid locations and the three monthly counters come back in one round
 * trip; months are calendar months in Asia/Dubai.
 */
export async function getEntitlementsForProfile(
  profileId: string,
): Promise<Entitlements> {
  if (profileId.trim() === "") {
    return buildEntitlements("", DEFAULT_TIER, 0, ZERO_USAGE);
  }

  // Quotas reset on the 1st in Dubai (UTC+4), not at UTC midnight.
  const monthStart = sql`date_trunc('month', now() AT TIME ZONE 'Asia/Dubai') AT TIME ZONE 'Asia/Dubai'`;

  const rows = await db
    .select({
      tier: profiles.subscriptionTier,
      paidLocations: profiles.paidLocations,
      // Written with explicit aliases: inside a single-table select Drizzle
      // renders column refs unqualified, so "user_id" = "id" would compare
      // ai_usage_log to itself.
      aiReplies: sql<number>`(
        select count(*)::int from ai_usage_log u
        where u.user_id = profiles.id
          and u.action_type = 'reply'
          and u.created_at >= ${monthStart}
      )`,
      chatMessages: sql<number>`(
        select count(*)::int from ai_usage_log u
        where u.user_id = profiles.id
          and u.action_type = 'chat'
          and u.created_at >= ${monthStart}
      )`,
      aiPostWrites: sql<number>`(
        select count(*)::int from ai_usage_log u
        where u.user_id = profiles.id
          and u.action_type = 'post'
          and u.created_at >= ${monthStart}
      )`,
      aiReports: sql<number>`(
        select count(*)::int from ai_usage_log u
        where u.user_id = profiles.id
          and u.action_type = 'report'
          and u.created_at >= ${monthStart}
      )`,
      posts: sql<number>`(
        select count(*)::int from ai_usage_log u
        where u.user_id = profiles.id
          and u.action_type = 'post_publish'
          and u.created_at >= ${monthStart}
      )`,
    })
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);

  const row = rows[0];
  if (row === undefined) {
    return buildEntitlements(profileId, DEFAULT_TIER, 0, ZERO_USAGE);
  }

  return buildEntitlements(
    profileId,
    (row.tier as PlanId | null) ?? DEFAULT_TIER,
    row.paidLocations ?? 0,
    {
      aiRepliesPerMonth: Number(row.aiReplies ?? 0),
      chatMessagesPerMonth: Number(row.chatMessages ?? 0),
      postsPerMonth: Number(row.posts ?? 0),
      aiPostWritesPerMonth: Number(row.aiPostWrites ?? 0),
      aiReportsPerMonth: Number(row.aiReports ?? 0),
    },
  );
}

/** Entitlements for the signed-in user, once per render. */
export const getEntitlements = cache(async (): Promise<Entitlements> => {
  const { userId, isAuthenticated } = await getCachedAuth();

  if (isAuthenticated !== true || (userId ?? "").trim() === "") {
    return buildEntitlements("", DEFAULT_TIER, 0, ZERO_USAGE);
  }

  return getEntitlementsForProfile(userId as string);
});

/**
 * The tier is one enum value, and three pages need it on almost every render.
 * Cached here, the whole render pays for it once and reads it through the
 * open database connection instead of Supabase's REST API.
 */
export const getSubscriptionTier = cache(async (): Promise<PlanId> => {
  const { userId, isAuthenticated } = await getCachedAuth();

  if (isAuthenticated !== true || (userId ?? "").trim() === "") {
    return DEFAULT_TIER;
  }

  const rows = await db
    .select({ tier: profiles.subscriptionTier })
    .from(profiles)
    .where(eq(profiles.id, userId as string))
    .limit(1);

  // A signed-in user with no profile row is a broken account, not a paying
  // one. Defaulting keeps the page rendering instead of erroring on it.
  return (rows[0]?.tier as PlanId | undefined) ?? DEFAULT_TIER;
});

export const canUseAI = cache(async (): Promise<boolean> => {
  const entitlements = await getEntitlements();
  return entitlements.features.ai;
});
