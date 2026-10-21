"use server";

import { z } from "zod";
import { count, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { createSafeAction, type ActionContext } from "@/lib/safe-action";
import { stripe } from "@/lib/stripe";
import { googleAccounts, locations, profiles } from "@/lib/db/schema";
import {
  STRIPE_PRICE_IDS,
  calculateProPrice,
  type BillingInterval,
} from "@/lib/config/subscription-plans";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { sanitizeInternalPath } from "@/lib/auth/redirect-utils";
import { getAppUrl } from "@/lib/utils";
import { resolvePortalReturnUrl } from "@/lib/billing/portal-return";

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

async function getOrigin(): Promise<string> {
  const headersList = await headers();
  const originHeader = headersList.get("origin") ?? "";
  return originHeader.trim() !== ""
    ? originHeader
    : (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");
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
    .where(eq(googleAccounts.profileId, profileId));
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
      const [locationCount, customerId, origin] = await Promise.all([
        countUserLocations(db, user.id),
        getOrCreateCustomerId(db, user.id, user.email),
        getOrigin(),
      ]);
      const quantity = Math.max(1, locationCount);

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
        success_url: `${origin}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/pricing?checkout=cancelled`,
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
  ): Promise<{ quantity: number; monthlyTotalCents: number }> => {
    const { quantity } = input;
    const { user, db, requestId } = ctx;

    if (verifyOwnership(user.id) !== true) {
      throw new Error("Unauthorized");
    }

    const startTime = Date.now();

    try {
      const profile = await db.query.profiles.findFirst({
        where: eq(profiles.id, user.id),
        columns: { stripeSubscriptionId: true },
      });

      const subscriptionId = (profile?.stripeSubscriptionId ?? "").trim();
      if (subscriptionId === "") {
        throw new Error(
          "No active subscription found. Please subscribe first.",
        );
      }

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      const item = subscription.items.data[0];
      if (item === undefined) {
        throw new Error("Subscription has no items");
      }

      await stripe.subscriptions.update(subscriptionId, {
        items: [{ id: item.id, quantity }],
        proration_behavior: "create_prorations",
      });

      await db
        .update(profiles)
        .set({ paidLocations: quantity, updatedAt: new Date() })
        .where(eq(profiles.id, user.id));

      const interval: BillingInterval =
        item.price.recurring?.interval === "year" ? "year" : "month";

      logInfo("✅ [Stripe Quantity] Subscription updated", {
        requestId,
        userId: user.id,
        subscriptionId,
        quantity,
        interval,
        duration: `${Date.now() - startTime}ms`,
      });

      // Named "monthly" by contract; for yearly subscriptions this is the yearly total.
      return {
        quantity,
        monthlyTotalCents: calculateProPrice(quantity, interval),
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
