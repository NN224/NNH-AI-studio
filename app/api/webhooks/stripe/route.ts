import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  getPlanByStripePriceId,
  type PlanId,
  SUBSCRIPTION_PLANS,
} from "@/lib/config/subscription-plans";
import { logError, logInfo, logWarn } from "@/lib/logger";

/**
 * Stripe Webhook Handler
 * Handles subscription lifecycle events and syncs with database
 *
 * Required env vars:
 * - STRIPE_SECRET_KEY: Stripe API key
 * - STRIPE_WEBHOOK_SECRET: Webhook signing secret from Stripe dashboard
 */

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

/**
 * Map Stripe Price ID to internal plan tier
 * Falls back to "starter" if price ID not found in config
 */
function mapPriceIdToTier(priceId: string): PlanId {
  const plan = getPlanByStripePriceId(priceId);

  if (plan) {
    return plan.id;
  }

  // Fallback: Check if price ID contains hints about the tier
  const priceLower = priceId.toLowerCase();
  if (priceLower.includes("pro") || priceLower.includes("professional")) {
    return "pro";
  }
  if (priceLower.includes("agency") || priceLower.includes("enterprise")) {
    return "agency";
  }
  if (priceLower.includes("starter") || priceLower.includes("basic")) {
    return "starter";
  }

  // Default to starter for unknown prices
  logWarn("[Stripe Webhook] Unknown price ID, defaulting to starter", {
    priceId,
    availablePrices: Object.values(SUBSCRIPTION_PLANS).map((p) => ({
      id: p.id,
      priceId: p.stripePriceId,
    })),
  });

  return "starter";
}

// Relevant Stripe event types we handle
const HANDLED_EVENTS = [
  "checkout.session.completed",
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

/**
 * Handle checkout.session.completed event
 * Updates user profile with Stripe customer and subscription IDs, upgrades to pro
 */
async function handleCheckoutSessionCompleted(
  event: Stripe.Event,
): Promise<void> {
  const session = event.data.object as Stripe.Checkout.Session;

  logInfo("[Stripe Webhook] Processing checkout.session.completed", {
    sessionId: session.id,
    customerId: session.customer,
    subscriptionId: session.subscription,
    customerEmail: session.customer_email,
  });

  // Validate required fields
  const customerEmail =
    session.customer_email ?? session.customer_details?.email;
  const customerId = session.customer;
  const subscriptionId = session.subscription;

  const emailStr =
    (customerEmail ?? "").trim() !== "" ? (customerEmail as string) : "";
  if (emailStr === "") {
    throw new Error("No customer email found in checkout session");
  }

  if (typeof customerId !== "string") {
    throw new Error("Invalid or missing customer ID in checkout session");
  }

  if (typeof subscriptionId !== "string") {
    throw new Error("Invalid or missing subscription ID in checkout session");
  }

  // Retrieve subscription to get price ID and period end
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const subscriptionItem = subscription.items.data[0];

  if (subscriptionItem === undefined || subscriptionItem === null) {
    throw new Error("No subscription items found in subscription");
  }

  const priceId = subscriptionItem.price.id;
  // In the latest Stripe API, current_period_end is on subscription items
  const currentPeriodEnd = new Date(subscriptionItem.current_period_end * 1000);

  // Map Stripe price to our internal tier
  const planTier = mapPriceIdToTier(priceId);

  // Find user by email
  const existingProfile = await db.query.profiles.findFirst({
    where: eq(profiles.email, emailStr),
  });

  if (existingProfile === undefined || existingProfile === null) {
    logError("[Stripe Webhook] Profile not found for email", {
      email: emailStr,
    });
    throw new Error(`Profile not found for email: ${emailStr}`);
  }

  // Update profile with Stripe data and set the appropriate tier
  await db
    .update(profiles)
    .set({
      stripeCustomerId: customerId,
      stripeSubscriptionId: subscriptionId,
      stripePriceId: priceId,
      stripeCurrentPeriodEnd: currentPeriodEnd,
      subscriptionTier: planTier,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, existingProfile.id));

  logWarn(`[Stripe Webhook] Profile upgraded to ${planTier}`, {
    profileId: existingProfile.id,
    email: emailStr,
    customerId,
    subscriptionId,
    priceId,
    planTier,
    currentPeriodEnd: currentPeriodEnd.toISOString(),
  });
}

/**
 * Handle invoice.payment_succeeded event
 * Updates the subscription period end date after successful payment
 */
async function handleInvoicePaymentSucceeded(
  event: Stripe.Event,
): Promise<void> {
  const invoice = event.data.object as Stripe.Invoice;

  // In the latest Stripe API, subscription info is in invoice.parent.subscription_details
  const subscriptionDetails = invoice.parent?.subscription_details;
  const subscriptionId = subscriptionDetails?.subscription;

  logWarn("[Stripe Webhook] Processing invoice.payment_succeeded", {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    subscriptionId:
      typeof subscriptionId === "string" ? subscriptionId : subscriptionId?.id,
  });

  const customerId = invoice.customer;

  if (typeof customerId !== "string") {
    throw new Error("Invalid or missing customer ID in invoice");
  }

  // Get subscription ID - could be string or object
  let subscriptionIdStr: string | undefined;
  if (typeof subscriptionId === "string") {
    subscriptionIdStr = subscriptionId;
  } else if (
    subscriptionId &&
    typeof subscriptionId === "object" &&
    "id" in subscriptionId
  ) {
    subscriptionIdStr = subscriptionId.id;
  }

  if ((subscriptionIdStr ?? "").trim() === "") {
    // This might be a one-time payment, not a subscription
    logWarn("[Stripe Webhook] Invoice is not for a subscription, skipping", {
      invoiceId: invoice.id,
    });
    return;
  }

  // Retrieve subscription to get current period end
  const subscription = await stripe.subscriptions.retrieve(
    subscriptionIdStr as string,
  );
  const subscriptionItem = subscription.items.data[0];

  if (subscriptionItem === undefined || subscriptionItem === null) {
    throw new Error("No subscription items found in subscription");
  }

  // In the latest Stripe API, current_period_end is on subscription items
  const currentPeriodEnd = new Date(subscriptionItem.current_period_end * 1000);
  const priceId = subscriptionItem.price.id;

  // Map Stripe price to our internal tier (handles plan upgrades/downgrades)
  const planTier = mapPriceIdToTier(priceId);

  // Find user by Stripe customer ID
  const existingProfile = await db.query.profiles.findFirst({
    where: eq(profiles.stripeCustomerId, customerId),
  });

  if (existingProfile === undefined || existingProfile === null) {
    logError("[Stripe Webhook] Profile not found for customer ID", {
      customerId,
    });
    throw new Error(`Profile not found for Stripe customer: ${customerId}`);
  }

  // Update subscription period end and tier (handles plan changes)
  await db
    .update(profiles)
    .set({
      stripeCurrentPeriodEnd: currentPeriodEnd,
      stripePriceId: priceId,
      subscriptionTier: planTier,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, existingProfile.id));

  logWarn("[Stripe Webhook] Subscription renewed/updated", {
    profileId: existingProfile.id,
    planTier,
    priceId,
    currentPeriodEnd: currentPeriodEnd.toISOString(),
  });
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

  const customerId = subscription.customer;

  if (typeof customerId !== "string") {
    throw new Error("Invalid or missing customer ID in subscription");
  }

  // Find user by Stripe customer ID
  const existingProfile = await db.query.profiles.findFirst({
    where: eq(profiles.stripeCustomerId, customerId),
  });

  if (existingProfile === undefined || existingProfile === null) {
    logError("[Stripe Webhook] Profile not found for customer ID", {
      customerId,
    });
    throw new Error(`Profile not found for Stripe customer: ${customerId}`);
  }

  // Downgrade to free tier and clear subscription data
  await db
    .update(profiles)
    .set({
      subscriptionTier: "free",
      stripeSubscriptionId: null,
      stripePriceId: null,
      stripeCurrentPeriodEnd: null,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, existingProfile.id));

  logWarn("[Stripe Webhook] Profile downgraded to free", {
    profileId: existingProfile.id,
    email: existingProfile.email,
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
