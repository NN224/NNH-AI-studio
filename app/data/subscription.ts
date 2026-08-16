// app/data/subscription.ts
// Data Access Layer for the signed-in user's subscription tier.

import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth/cached-auth";
import type { PlanId } from "@/lib/config/subscription-plans";

/**
 * The tier is one enum value, and three pages need it on almost every render.
 *
 * Each of them used to fetch it over Supabase's REST API, which meant a fresh
 * HTTPS request for a value the open database connection could return, plus a
 * separate auth round trip to learn the user id. Cached here, the whole render
 * pays for it once and reads it through the connection it already holds.
 */

const DEFAULT_TIER: PlanId = "free";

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

/** AI features are gated on any paid tier. */
export const canUseAI = cache(async (): Promise<boolean> => {
  const tier = await getSubscriptionTier();
  return tier !== "free";
});
