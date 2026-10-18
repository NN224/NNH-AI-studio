import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getPlanByStripePriceId } from "@/lib/config/subscription-plans";
import { logError, logInfo, logWarn } from "@/lib/logger";

/**
 * Stripe Webhook Handler
 * Handles subscription lifecycle events and syncs with database.
 * Pro is billed per location: the subscription item quantity is mirrored
 * into profiles.paid_locations.
 *
 * Required env vars:
 * - STRIPE_SECRET_KEY: Stripe API key
 * - STRIPE_WEBHOOK_SECRET: Webhook signing secret from Stripe dashboard
 */

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

// Relevant Stripe event types we handle
const HANDLED_EVENTS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "invoice.payment_succeeded",
  "customer.subscription.deleted",
] as const;

type StripeEventType = (typeof HANDLED_EVENTS)[number];

/**
 * POST handler for Stripe webhooks
 * Verifies signature and processes subscription events
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const startTime = Date.now();

  logWarn("[Stripe Webhook] Received request", {
    timestamp: new Date().toISOString(),
  });

  // Validate webhook secret is configured
  if ((WEBHOOK_SECRET ?? "").trim() === "") {
    logError("[Stripe Webhook] STRIPE_WEBHOOK_SECRET is not configured");
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 },
    );
  }

  // Get the raw body for signature verification
  const body = await request.text();
  const headersList = await headers();
  const signature = headersList.get("stripe-signature");

  if ((signature ?? "").trim() === "") {
    logError("[Stripe Webhook] Missing stripe-signature header");
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 400 },
    );
  }

  // Verify webhook signature (signature and WEBHOOK_SECRET validated above)
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature as string,
      WEBHOOK_SECRET as string,
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    logError("[Stripe Webhook] Signature verification failed", {
      error: errorMessage,
    });
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${errorMessage}` },
      { status: 400 },
    );
  }

  logWarn("[Stripe Webhook] Event verified", {
    type: event.type,
    id: event.id,
  });

  // Skip unhandled event types
  if (!HANDLED_EVENTS.includes(event.type as StripeEventType)) {
    logWarn("[Stripe Webhook] Skipping unhandled event type", {
      type: event.type,
    });
    return NextResponse.json({ received: true, handled: false });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutSessionCompleted(event);
        break;

      case "customer.subscription.created":
      case "customer.subscription.updated":
        await applySubscriptionToProfile(
          event.data.object as Stripe.Subscription,
        );
        break;

      case "invoice.payment_succeeded":
        await handleInvoicePaymentSucceeded(event);
        break;

      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event);
        break;
    }

    const duration = Date.now() - startTime;
    logInfo("[Stripe Webhook] Event processed successfully", {
      type: event.type,
      id: event.id,
      duration: `${duration}ms`,
    });

    return NextResponse.json({ received: true, handled: true });
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;

    logError("[Stripe Webhook] Failed to process event", {
      type: event.type,
      id: event.id,
      error: errorMessage,
      stack: errorStack,
      duration: `${duration}ms`,
    });

    return NextResponse.json(
      { error: "Failed to process webhook", message: errorMessage },
      { status: 500 },
    );
  }
}

type ProfileRow = typeof profiles.$inferSelect;

interface ProfileLookupHints {
  /** profileId from checkout session metadata */
  profileId?: string | null;
  /** Customer email; only checkout.session.completed passes this */
  email?: string | null;
}

function customerIdOf(
  customer: string | Stripe.Customer | Stripe.DeletedCustomer | null,
): string | null {
  if (typeof customer === "string") return customer;
  return customer?.id ?? null;
}

function nonEmpty(value: string | null | undefined): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed === "" ? null : trimmed;
}

async function findProfileById(id: string): Promise<ProfileRow | undefined> {
  return db.query.profiles.findFirst({ where: eq(profiles.id, id) });
}

/**
 * Find the profile for a subscription: Stripe customer id first, then
 * subscription metadata profileId (set via subscription_data.metadata), then
 * checkout metadata profileId, then (checkout only) customer email.
 */
async function findProfileForSubscription(
  subscription: Stripe.Subscription,
  hints: ProfileLookupHints,
): Promise<ProfileRow | undefined> {
  const customerId = customerIdOf(subscription.customer);
  if (customerId !== null) {
    const byCustomer = await db.query.profiles.findFirst({
      where: eq(profiles.stripeCustomerId, customerId),
    });
    if (byCustomer) return byCustomer;
  }

  // userId is the metadata key used by checkouts created before per-location pricing
  const candidateIds = [
    nonEmpty(subscription.metadata?.profileId),
    nonEmpty(hints.profileId),
    nonEmpty(subscription.metadata?.userId),
  ].filter((id): id is string => id !== null);

  for (const id of candidateIds) {
    const byId = await findProfileById(id);
    if (byId) return byId;
  }

  const email = nonEmpty(hints.email);
  if (email !== null) {
    return db.query.profiles.findFirst({ where: eq(profiles.email, email) });
  }

  return undefined;
}

/**
 * Mirror a Stripe subscription onto the owning profile: tier, paid locations
 * and stripe_* columns. Unknown price ids keep the current tier.
 */
const ACTIVE_SUBSCRIPTION_STATUSES = new Set<Stripe.Subscription.Status>([
  "active",
  "trialing",
  "past_due",
]);

async function applySubscriptionToProfile(
  subscription: Stripe.Subscription,
  hints: ProfileLookupHints = {},
): Promise<void> {
  const item = subscription.items.data[0];
  if (item === undefined) {
    throw new Error(`No items found in subscription ${subscription.id}`);
  }

  const priceId = item.price.id;
  const quantity = item.quantity ?? 1;
  const currentPeriodEnd = new Date(item.current_period_end * 1000);
  const resolved = getPlanByStripePriceId(priceId);

  const profile = await findProfileForSubscription(subscription, hints);
  if (profile === undefined) {
    logError("[Stripe Webhook] Profile not found for subscription", {
      subscriptionId: subscription.id,
      customerId: customerIdOf(subscription.customer),
    });
    throw new Error(
      `Profile not found for Stripe subscription: ${subscription.id}`,
    );
  }

  if (resolved === null) {
    logWarn("[Stripe Webhook] Unknown price ID, keeping current tier", {
      profileId: profile.id,
      priceId,
      currentTier: profile.subscriptionTier,
    });
  }

  // Stripe sends updates for subscriptions that never completed payment or
  // lapsed; those must not grant a paid tier. Grace statuses keep access.
  const grantsAccess = ACTIVE_SUBSCRIPTION_STATUSES.has(subscription.status);
  const nextTier = grantsAccess
    ? (resolved?.plan ?? profile.subscriptionTier)
    : "free";

  const customerId = customerIdOf(subscription.customer);

  await db
    .update(profiles)
    .set({
      subscriptionTier: nextTier,
      paidLocations: quantity,
      ...(customerId !== null ? { stripeCustomerId: customerId } : {}),
      stripeSubscriptionId: subscription.id,
      stripePriceId: priceId,
      stripeCurrentPeriodEnd: currentPeriodEnd,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, profile.id));

  logWarn("[Stripe Webhook] Subscription applied to profile", {
    profileId: profile.id,
    subscriptionId: subscription.id,
    status: subscription.status,
    priceId,
    plan: nextTier,
    interval: resolved?.interval ?? null,
    quantity,
    currentPeriodEnd: currentPeriodEnd.toISOString(),
  });
}

/**
 * Handle checkout.session.completed event
 * Retrieves the new subscription and applies it to the profile
 */
async function handleCheckoutSessionCompleted(
  event: Stripe.Event,
): Promise<void> {
  const session = event.data.object as Stripe.Checkout.Session;

  logInfo("[Stripe Webhook] Processing checkout.session.completed", {
    sessionId: session.id,
    customerId: session.customer,
    subscriptionId: session.subscription,
  });

  const subscriptionId =
    typeof session.subscription === "string"
      ? session.subscription
      : (session.subscription?.id ?? null);

  if (subscriptionId === null) {
    logWarn("[Stripe Webhook] Checkout session has no subscription, skipping", {
      sessionId: session.id,
      mode: session.mode,
    });
    return;
  }

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);

  await applySubscriptionToProfile(subscription, {
    profileId: session.metadata?.profileId ?? session.metadata?.userId,
    email: session.customer_email ?? session.customer_details?.email,
  });
}

/**
 * Handle invoice.payment_succeeded event
 * Re-syncs the subscription (period end, price, quantity) after payment
 */
async function handleInvoicePaymentSucceeded(
  event: Stripe.Event,
): Promise<void> {
  const invoice = event.data.object as Stripe.Invoice;

  // In the latest Stripe API, subscription info is in invoice.parent.subscription_details
  const subscriptionRef = invoice.parent?.subscription_details?.subscription;
  const subscriptionId =
    typeof subscriptionRef === "string"
      ? subscriptionRef
      : (subscriptionRef?.id ?? null);

  logWarn("[Stripe Webhook] Processing invoice.payment_succeeded", {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    subscriptionId,
  });

  if (nonEmpty(subscriptionId) === null) {
    // One-time payment, not a subscription
    logWarn("[Stripe Webhook] Invoice is not for a subscription, skipping", {
      invoiceId: invoice.id,
    });
    return;
  }

  const subscription = await stripe.subscriptions.retrieve(
    subscriptionId as string,
  );
  await applySubscriptionToProfile(subscription);
}

/**
 * Handle customer.subscription.deleted event
 * Downgrades user to free tier when subscription is canceled
 */
async function handleSubscriptionDeleted(event: Stripe.Event): Promise<void> {
  const subscription = event.data.object as Stripe.Subscription;

  logWarn("[Stripe Webhook] Processing customer.subscription.deleted", {
    subscriptionId: subscription.id,
    customerId: subscription.customer,
  });

  const profile = await findProfileForSubscription(subscription, {});
  if (profile === undefined) {
    logError("[Stripe Webhook] Profile not found for deleted subscription", {
      subscriptionId: subscription.id,
      customerId: customerIdOf(subscription.customer),
    });
    throw new Error(
      `Profile not found for Stripe subscription: ${subscription.id}`,
    );
  }

  await db
    .update(profiles)
    .set({
      subscriptionTier: "free",
      paidLocations: 0,
      stripeSubscriptionId: null,
      stripePriceId: null,
      stripeCurrentPeriodEnd: null,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, profile.id));

  logWarn("[Stripe Webhook] Profile downgraded to free", {
    profileId: profile.id,
  });
}

/**
 * GET handler for health checks
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: "ok",
    service: "stripe-webhook",
    timestamp: new Date().toISOString(),
  });
}
