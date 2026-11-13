"use server";

import { z } from "zod";
import { and, count, eq } from "drizzle-orm";
import { createSafeAction, type ActionContext } from "@/lib/safe-action";
import { stripe } from "@/lib/stripe";
import { googleAccounts, locations, profiles } from "@/lib/db/schema";
import {
  STRIPE_PRICE_IDS,
  type BillingInterval,
} from "@/lib/config/subscription-plans";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { getAppUrl } from "@/lib/utils";
import { resolvePortalReturnUrl } from "@/lib/billing/portal-return";
import { UserFacingError } from "@/lib/errors";
import { updateSubscriptionQuantity } from "@/lib/billing/subscription-quantity";

/**
 * Stripe Checkout Actions
 * Server actions for creating Stripe checkout sessions and managing subscriptions.
 * Pro is billed per location: subscription quantity = number of locations.
 */

/**
 * Verify user ownership (user-scoped resource)
 * Stripe sessions are user-scoped, so ownership is implicit via auth
 */
function verifyOwnership(userId: string): boolean {
  return Boolean(userId); // Auth is handled by createSafeAction
}

function resolvePriceId(interval: BillingInterval): string {
  const priceId =
    interval === "year"
      ? STRIPE_PRICE_IDS.proYearly
      : STRIPE_PRICE_IDS.proMonthly;
  if (priceId === "") {
    const envName =
      interval === "year"
        ? "NEXT_PUBLIC_STRIPE_PRICE_PRO_YEARLY"
        : "NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY";
    throw new Error(`Pro ${interval}ly price is not configured (${envName})`);
  }
  return priceId;
}

async function countUserLocations(
  db: ActionContext["db"],
  profileId: string,
): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        eq(googleAccounts.profileId, profileId),
        // A profile not live on Google is not billed.
        eq(locations.isLiveOnGoogle, true),
      ),
    );
  return Number(row?.value ?? 0);
}

/** Returns the profile's Stripe customer id, creating the customer when missing. */
async function getOrCreateCustomerId(
  db: ActionContext["db"],
  profileId: string,
  email: string | undefined,
): Promise<string> {
  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.id, profileId),
    columns: { stripeCustomerId: true, email: true },
  });

  const existing = (profile?.stripeCustomerId ?? "").trim();
  if (existing !== "") return existing;

  const customer = await stripe.customers.create({
    email: email ?? profile?.email ?? undefined,
    metadata: { profileId },
  });

  await db
    .update(profiles)
    .set({ stripeCustomerId: customer.id, updatedAt: new Date() })
    .where(eq(profiles.id, profileId));

  return customer.id;
}

const createCheckoutSessionSchema = z.object({
  interval: z.enum(["month", "year"]),
  locations: z.number().int().min(1).max(100).optional(),
});

type CreateCheckoutSessionInput = z.infer<typeof createCheckoutSessionSchema>;

/**
 * Create a Stripe Checkout Session for the Pro subscription.
 * The price comes from server config and the quantity from the user's own
 * location count; the client only picks the billing interval.
 */
export const createCheckoutSession = createSafeAction(
  createCheckoutSessionSchema,
  async (input: CreateCheckoutSessionInput, ctx): Promise<{ url: string }> => {
    const { interval } = input;
    const { user, db, requestId } = ctx;

    if (verifyOwnership(user.id) !== true) {
      throw new Error("Unauthorized");
    }

    const startTime = Date.now();
    const priceId = resolvePriceId(interval);

    try {
      const profile = await db.query.profiles.findFirst({
        where: eq(profiles.id, user.id),
        columns: { stripeSubscriptionId: true },
      });

      if ((profile?.stripeSubscriptionId ?? "").trim() !== "") {
        throw new UserFacingError(
          "You already have an active subscription. Manage it from Billing.",
        );
      }

      const [locationCount, customerId] = await Promise.all([
        countUserLocations(db, user.id),
        getOrCreateCustomerId(db, user.id, user.email),
      ]);

      // The profile column is only set by the webhook; ask Stripe directly so a
      // paid-but-not-yet-synced subscription also blocks a second checkout.
      const live = await stripe.subscriptions.list({
        customer: customerId,
        status: "active",
        limit: 1,
      });
      if (live.data.length > 0) {
        throw new UserFacingError(
          "You already have an active subscription. Manage it from Billing.",
        );
      }
      const quantity = Math.max(input.locations ?? 1, locationCount, 1);
      const appUrl = getAppUrl();

      logWarn("💳 [Stripe Checkout] Starting", {
        requestId,
        userId: user.id,
        priceId,
        interval,
        quantity,
      });

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        payment_method_types: ["card"],
        customer: customerId,
        line_items: [{ price: priceId, quantity }],
        success_url: `${appUrl}/dashboard/settings?tab=billing&checkout=success`,
        cancel_url: `${appUrl}/pricing?checkout=cancelled`,
        metadata: { profileId: user.id },
        allow_promotion_codes: true,
        billing_address_collection: "auto",
        subscription_data: {
          metadata: { profileId: user.id },
        },
      });

      if ((session.url ?? "").trim() === "") {
        throw new Error("Failed to create checkout session");
      }

      logInfo("✅ [Stripe Checkout] Session created", {
        requestId,
        userId: user.id,
        sessionId: session.id,
        duration: `${Date.now() - startTime}ms`,
      });

      return { url: session.url as string };
    } catch (error) {
      logError("❌ [Stripe Checkout] Failed", {
        requestId,
        userId: user.id,
        priceId,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);

const updateSubscriptionQuantitySchema = z.object({
  quantity: z.number().int().min(1).max(500),
});

type UpdateSubscriptionQuantityInput = z.infer<
  typeof updateSubscriptionQuantitySchema
>;

/**
 * Change the number of paid locations on the user's Pro subscription.
 * Stripe prorates the difference; profiles.paid_locations mirrors the new quantity.
 */
export const updateSubscriptionQuantityAction = createSafeAction(
  updateSubscriptionQuantitySchema,
  async (
    input: UpdateSubscriptionQuantityInput,
    ctx,
  ): Promise<{
    quantity: number;
    totalCents: number;
    interval: BillingInterval;
  }> => {
    const { quantity } = input;
    const { user, db, requestId } = ctx;

    if (verifyOwnership(user.id) !== true) {
      throw new Error("Unauthorized");
    }

    const startTime = Date.now();

    try {
      const result = await updateSubscriptionQuantity({
        profileId: user.id,
        quantity,
        db,
      });

      logInfo("✅ [Stripe Quantity] Subscription updated", {
        requestId,
        userId: user.id,
        subscriptionId: result.subscriptionId,
        quantity: result.quantity,
        interval: result.interval,
        duration: `${Date.now() - startTime}ms`,
      });

      return {
        quantity: result.quantity,
        totalCents: result.totalCents,
        interval: result.interval,
      };
    } catch (error) {
      logError("❌ [Stripe Quantity] Failed", {
        requestId,
        userId: user.id,
        quantity,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);

// Schema for customer portal session
const createPortalSessionSchema = z.object({
  returnUrl: z.string().optional(),
  returnPath: z.string().optional(),
});

/**
 * Create a Stripe Customer Portal session
 * Allows users to manage their subscription (upgrade, downgrade, cancel)
 */
export const createPortalSession = createSafeAction(
  createPortalSessionSchema,
  async (input, ctx): Promise<{ url: string }> => {
    const { user, db, requestId } = ctx;

    if (verifyOwnership(user.id) !== true) {
      throw new Error("Unauthorized");
    }

    const startTime = Date.now();

    logWarn("💳 [Stripe Portal] Starting", {
      requestId,
      userId: user.id,
      timestamp: new Date().toISOString(),
    });

    try {
      const profile = await db.query.profiles.findFirst({
        where: eq(profiles.id, user.id),
      });

      if (!profile || (profile.stripeCustomerId ?? "").trim() === "") {
        throw new Error(
          "No active subscription found. Please subscribe first.",
        );
      }

      const customerId = profile.stripeCustomerId as string;
      const returnUrl = resolvePortalReturnUrl(
        input.returnPath ?? input.returnUrl,
      );

      const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnUrl,
      });

      logInfo("✅ [Stripe Portal] Session created", {
        requestId,
        userId: user.id,
        duration: `${Date.now() - startTime}ms`,
      });

      return {
        url: (session.url ?? "").trim() !== "" ? (session.url as string) : "",
      };
    } catch (error) {
      logError("❌ [Stripe Portal] Failed", {
        requestId,
        userId: user.id,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);
