"use server";

import { and, count, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations, profiles } from "@/lib/db/schema";
import { createSafeAction, type ActionContext } from "@/lib/safe-action";
import { isOwnerEmail } from "@/lib/config/owner";
import { UserFacingError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { normalizeGrant } from "@/lib/billing/manual-plan";
import { rebalancePausedLocations } from "@/lib/locations/pause";

/**
 * Owner-only: grant or revoke a paid plan by hand, for deals invoiced outside
 * Stripe. A Stripe customer is never changed here; Stripe stays the source.
 */

function assertOwner(email: string | null | undefined): void {
  if (!isOwnerEmail(email)) {
    throw new Error("Unauthorized: Owner access required");
  }
}

async function loadTarget(
  db: ActionContext["db"],
  profileId: string,
): Promise<{
  id: string;
  stripeSubscriptionId: string | null;
  manualPlanUntil: Date | null;
}> {
  const [target] = await db
    .select({
      id: profiles.id,
      stripeSubscriptionId: profiles.stripeSubscriptionId,
      manualPlanUntil: profiles.manualPlanUntil,
    })
    .from(profiles)
    .where(and(eq(profiles.id, profileId), eq(profiles.isDeleted, false)))
    .limit(1);
  if (target === undefined) {
    throw new UserFacingError("Account not found.");
  }
  return target;
}

export const listAccountsForOwnerAction = createSafeAction(
  z.object({}),
  async (_input, ctx) => {
    assertOwner(ctx.user.email);
    const rows = await ctx.db
      .select({
        id: profiles.id,
        email: profiles.email,
        fullName: profiles.fullName,
        tier: profiles.subscriptionTier,
        paidLocations: profiles.paidLocations,
        manualPlanUntil: profiles.manualPlanUntil,
        stripeSubscriptionId: profiles.stripeSubscriptionId,
        locationCount: count(locations.id),
      })
      .from(profiles)
      .leftJoin(googleAccounts, eq(googleAccounts.profileId, profiles.id))
      // Counted like the plan cap: profiles not live on Google do not count.
      .leftJoin(
        locations,
        and(
          eq(locations.accountId, googleAccounts.id),
          eq(locations.isLiveOnGoogle, true),
        ),
      )
      .where(eq(profiles.isDeleted, false))
      .groupBy(profiles.id)
      .orderBy(profiles.email);

    return rows.map(({ stripeSubscriptionId, ...row }) => ({
      ...row,
      hasStripeSubscription: stripeSubscriptionId !== null,
    }));
  },
);

const grantSchema = z.object({
  profileId: z.string().uuid(),
  plan: z.enum(["pro", "agency"]),
  locations: z.number().int().min(1).max(1000).optional(),
  until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const grantPlanAction = createSafeAction(
  grantSchema,
  async (input, ctx) => {
    assertOwner(ctx.user.email);
    const grant = normalizeGrant(input, new Date());
    const target = await loadTarget(ctx.db, input.profileId);
    if (target.stripeSubscriptionId !== null) {
      throw new UserFacingError(
        "This account pays through Stripe. Change its plan in Stripe.",
      );
    }

    const written = await ctx.db
      .update(profiles)
      .set({
        subscriptionTier: grant.plan,
        paidLocations: grant.paidLocations,
        manualPlanUntil: grant.until,
        updatedAt: new Date(),
      })
      // Re-checked in the write so a checkout finishing meanwhile wins.
      .where(
        and(eq(profiles.id, target.id), isNull(profiles.stripeSubscriptionId)),
      )
      .returning({ id: profiles.id });
    if (written.length === 0) {
      throw new UserFacingError(
        "This account pays through Stripe. Change its plan in Stripe.",
      );
    }

    logger.info({
      action: "grantPlanAction",
      message: "Manual plan granted",
      by: ctx.user.email,
      profileId: target.id,
      plan: grant.plan,
      paidLocations: grant.paidLocations,
      until: grant.until.toISOString(),
    });

    await rebalancePausedLocations(target.id);
    return { profileId: target.id };
  },
);

export const revokePlanAction = createSafeAction(
  z.object({ profileId: z.string().uuid() }),
  async (input, ctx) => {
    assertOwner(ctx.user.email);
    const target = await loadTarget(ctx.db, input.profileId);
    if (
      target.manualPlanUntil === null ||
      target.stripeSubscriptionId !== null
    ) {
      throw new UserFacingError("This account has no manual plan to revoke.");
    }

    await ctx.db
      .update(profiles)
      .set({
        subscriptionTier: "free",
        paidLocations: 0,
        manualPlanUntil: null,
        updatedAt: new Date(),
      })
      .where(
        and(eq(profiles.id, target.id), isNull(profiles.stripeSubscriptionId)),
      );

    logger.info({
      action: "revokePlanAction",
      message: "Manual plan revoked",
      by: ctx.user.email,
      profileId: target.id,
    });

    await rebalancePausedLocations(target.id);
    return { profileId: target.id };
  },
);
