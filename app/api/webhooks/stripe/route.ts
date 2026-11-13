import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getPlanByStripePriceId } from "@/lib/config/subscription-plans";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { rebalancePausedLocations } from "@/lib/locations/pause";
import { inngest } from "@/lib/inngest/client";
import { sendEmail } from "@/lib/email/send-email";
import { getAppUrl } from "@/lib/utils";
import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  isDuplicateSubscription,
  subscriptionSyncAction,
} from "@/lib/billing/subscription-sync";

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
  "invoice.payment_failed",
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
        // Re-fetch: retried events can carry a stale subscription snapshot
        await syncSubscription((event.data.object as Stripe.Subscription).id);
        break;

      case "invoice.payment_succeeded":
        await handleInvoicePaymentSucceeded(event);
        break;

      case "invoice.payment_failed":
        await handleInvoicePaymentFailed(event);
        break;

      case "customer.subscription.deleted":
        await downgradeProfileForSubscription(
          event.data.object as Stripe.Subscription,
        );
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
  /** clientReferenceId from checkout session */
  clientReferenceId?: string | null;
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
 * subscription metadata profileId, then checkout metadata profileId / client_reference_id.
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
    nonEmpty(hints.clientReferenceId),
  ].filter((id): id is string => id !== null);

  for (const id of candidateIds) {
    const byId = await findProfileById(id);
    if (byId) return byId;
  }

  return undefined;
}

/**
 * Retrieve the subscription's current state from Stripe and sync it: ended
 * subscriptions take the deleted path, everything else is applied.
 */
async function syncSubscription(
  subscriptionId: string,
  hints: ProfileLookupHints = {},
): Promise<string | undefined> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  if (subscriptionSyncAction(subscription.status) === "downgrade") {
    await downgradeProfileForSubscription(subscription);
    return undefined;
  }
  return applySubscriptionToProfile(subscription, hints);
}

/** Current Stripe status of a subscription, or null if Stripe no longer has it. */
async function currentStatusOf(
  subscriptionId: string,
): Promise<Stripe.Subscription.Status | null> {
  try {
    return (await stripe.subscriptions.retrieve(subscriptionId)).status;
  } catch (err) {
    if (
      err instanceof Stripe.errors.StripeInvalidRequestError &&
      err.code === "resource_missing"
    ) {
      return null;
    }
    throw err;
  }
}

/**
 * Mirror a Stripe subscription onto the owning profile: tier, paid locations
 * and stripe_* columns. Unknown price ids keep the current tier.
 */
async function applySubscriptionToProfile(
  subscription: Stripe.Subscription,
  hints: ProfileLookupHints = {},
): Promise<string | undefined> {
  // Ignore incomplete or incomplete_expired subscriptions (do not demote)
  if (
    subscription.status === "incomplete" ||
    subscription.status === "incomplete_expired"
  ) {
    logWarn("[Stripe Webhook] Ignoring incomplete subscription", {
      subscriptionId: subscription.id,
      status: subscription.status,
    });
    return undefined;
  }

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

  // Profile already has a DIFFERENT subscription: never clobber one that is
  // still live. A second paid one is a duplicate checkout and gets cancelled;
  // a replacement for an ended subscription is applied normally.
  if (
    profile.stripeSubscriptionId &&
    profile.stripeSubscriptionId !== subscription.id
  ) {
    const currentStatus = await currentStatusOf(profile.stripeSubscriptionId);
    if (
      currentStatus !== null &&
      isDuplicateSubscription(subscription.status, currentStatus)
    ) {
      logError(
        "[Stripe Webhook] Duplicate subscription cancelled; refund the customer manually if charged",
        {
          profileId: profile.id,
          currentSubscriptionId: profile.stripeSubscriptionId,
          duplicateSubscriptionId: subscription.id,
          customerId: customerIdOf(subscription.customer),
        },
      );
      await stripe.subscriptions.cancel(subscription.id);
      return undefined;
    }
    if (
      currentStatus !== null &&
      ACTIVE_SUBSCRIPTION_STATUSES.has(currentStatus)
    ) {
      logWarn(
        "[Stripe Webhook] Skipping apply: profile already has a different subscription",
        {
          profileId: profile.id,
          currentSubscriptionId: profile.stripeSubscriptionId,
          eventSubscriptionId: subscription.id,
        },
      );
      return undefined;
    }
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
  const stripeCancelAtPeriodEnd = subscription.cancel_at_period_end === true;

  await db
    .update(profiles)
    .set({
      subscriptionTier: nextTier,
      paidLocations: quantity,
      ...(customerId !== null ? { stripeCustomerId: customerId } : {}),
      stripeSubscriptionId: subscription.id,
      stripePriceId: priceId,
      stripeCurrentPeriodEnd: currentPeriodEnd,
      stripeCancelAtPeriodEnd,
      manualPlanUntil: null,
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
    cancelAtPeriodEnd: stripeCancelAtPeriodEnd,
    currentPeriodEnd: currentPeriodEnd.toISOString(),
  });

  await rebalancePausedLocations(profile.id);
  return profile.id;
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

  const appliedProfileId = await syncSubscription(subscriptionId, {
    profileId: session.metadata?.profileId ?? session.metadata?.userId,
    clientReferenceId: session.client_reference_id,
  });

  if (appliedProfileId) {
    try {
      await inngest.send({
        name: "app/sync.all",
        data: {
          userId: appliedProfileId,
          manual: true,
        },
      });
      logInfo(
        "[Stripe Webhook] Dispatched app/sync.all for checkout completion",
        {
          userId: appliedProfileId,
          sessionId: session.id,
        },
      );
    } catch (err) {
      logError(
        "[Stripe Webhook] Failed to dispatch inngest sync after checkout",
        {
          userId: appliedProfileId,
          error: err instanceof Error ? err.message : String(err),
        },
      );
    }
  }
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

  await syncSubscription(subscriptionId as string);
}

/**
 * Handle invoice.payment_failed event
 * Sends notification email to user to update billing details
 */
async function handleInvoicePaymentFailed(event: Stripe.Event): Promise<void> {
  const invoice = event.data.object as Stripe.Invoice;
  const customerId = customerIdOf(invoice.customer);

  logWarn("[Stripe Webhook] Processing invoice.payment_failed", {
    invoiceId: invoice.id,
    customerId,
  });

  if (customerId === null) {
    logWarn(
      "[Stripe Webhook] Invoice payment failed has no customer ID, skipping",
      {
        invoiceId: invoice.id,
      },
    );
    return;
  }

  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.stripeCustomerId, customerId),
  });

  if (!profile || !profile.email) {
    logWarn(
      "[Stripe Webhook] Profile not found or has no email for failed invoice",
      {
        customerId,
        invoiceId: invoice.id,
      },
    );
    return;
  }

  const billingUrl = `${getAppUrl()}/dashboard/settings?tab=billing`;
  const subject = "Payment failed for your NNH AI Studio subscription";
  const html = `
    <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #111827;">
      <h2 style="color: #111827; margin-bottom: 16px;">Payment Failed</h2>
      <p style="font-size: 16px; line-height: 24px; color: #374151;">
        We were unable to process your card payment for your NNH AI Studio subscription.
      </p>
      <p style="font-size: 16px; line-height: 24px; color: #374151;">
        Stripe will retry the payment automatically. To prevent any interruption to your service, please update your billing details.
      </p>
      <p style="margin: 32px 0;">
        <a href="${billingUrl}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">
          Update Payment Method
        </a>
      </p>
      <p style="font-size: 14px; color: #6b7280;">
        Or copy and paste this link into your browser: <br/>
        <a href="${billingUrl}" style="color: #2563eb;">${billingUrl}</a>
      </p>
    </div>
  `;

  try {
    await sendEmail({
      to: profile.email,
      subject,
      html,
    });
    logInfo("[Stripe Webhook] Payment failed email sent", {
      profileId: profile.id,
      email: profile.email,
    });
  } catch (error) {
    logError("[Stripe Webhook] Failed to send payment failed email", {
      profileId: profile.id,
      email: profile.email,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * Downgrade the owning profile to free when its subscription has ended
 * (customer.subscription.deleted, or any event whose re-fetched status ended).
 */
async function downgradeProfileForSubscription(
  subscription: Stripe.Subscription,
): Promise<void> {
  logWarn("[Stripe Webhook] Processing ended subscription", {
    subscriptionId: subscription.id,
    customerId: subscription.customer,
  });

  const profile = await findProfileForSubscription(subscription, {});
  if (profile === undefined) {
    logWarn("[Stripe Webhook] Profile not found for deleted subscription", {
      subscriptionId: subscription.id,
      customerId: customerIdOf(subscription.customer),
    });
    return;
  }

  if (
    profile.stripeSubscriptionId &&
    profile.stripeSubscriptionId !== subscription.id
  ) {
    logWarn(
      "[Stripe Webhook] Skipping deletion for different active subscription",
      {
        profileId: profile.id,
        currentSubscriptionId: profile.stripeSubscriptionId,
        deletedSubscriptionId: subscription.id,
      },
    );
    return;
  }

  await db
    .update(profiles)
    .set({
      subscriptionTier: "free",
      paidLocations: 0,
      stripeSubscriptionId: null,
      stripePriceId: null,
      stripeCurrentPeriodEnd: null,
      stripeCancelAtPeriodEnd: false,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, profile.id));

  logWarn("[Stripe Webhook] Profile downgraded to free", {
    profileId: profile.id,
  });

  await rebalancePausedLocations(profile.id);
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
