"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createSafeAction, type ActionState } from "@/lib/safe-action";
import { stripe } from "@/lib/stripe";
import { headers } from "next/headers";
import { logError, logWarn } from "@/lib/logger";

/**
 * Stripe Checkout Actions
 * Server actions for creating Stripe checkout sessions and managing subscriptions
 */

// ============================================================================
// Ownership Verification
// ============================================================================

/**
 * Verify user ownership (user-scoped resource)
 * Stripe sessions are user-scoped, so ownership is implicit via auth
 */
function verifyOwnership(userId: string): boolean {
  return Boolean(userId); // Auth is handled by createSafeAction
}

// Schema for checkout session creation
const createCheckoutSessionSchema = z.object({
  priceId: z.string().min(1, "Price ID is required"),
});

type CreateCheckoutSessionInput = z.infer<typeof createCheckoutSessionSchema>;

/**
 * Create a Stripe Checkout Session for subscription
 * Redirects user to Stripe's hosted checkout page
 *
 * SECURITY NOTE: priceId is validated by Stripe against configured prices.
 * We never trust client-provided amounts - Stripe determines the price server-side.
 */
export const createCheckoutSession = createSafeAction(
  createCheckoutSessionSchema,
  async (input: CreateCheckoutSessionInput, ctx): Promise<{ url: string }> => {
    const { priceId } = input;
    const { user, requestId } = ctx;

    // Verify ownership (user-scoped resource)
    if (verifyOwnership(user.id) !== true) {
      throw new Error("Unauthorized");
    }

    const startTime = Date.now();

    logWarn("💳 [Stripe Checkout] Starting", {
      requestId,
      userId: user.id,
      priceId,
      timestamp: new Date().toISOString(),
    });

    // Get the origin from headers for redirect URLs
    const headersList = await headers();
    const originHeader = headersList.get("origin") ?? "";
    const origin =
      originHeader.trim() !== ""
        ? originHeader
        : (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");

    try {
      // Create Stripe checkout session
      // IMPORTANT: Price is determined by Stripe's priceId configuration, NOT client input
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        payment_method_types: ["card"],
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        // Pre-fill customer email for better UX
        customer_email: user.email,
        // Success and cancel URLs
        success_url: `${origin}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/pricing?checkout=cancelled`,
        // Store user ID in metadata for webhook processing
        metadata: {
          userId: user.id,
        },
        // Allow promotion codes
        allow_promotion_codes: true,
        // Billing address collection
        billing_address_collection: "auto",
        // Subscription data
        subscription_data: {
          metadata: {
            userId: user.id,
          },
        },
      });

      if ((session.url ?? "").trim() === "") {
        throw new Error("Failed to create checkout session");
      }

      logWarn("✅ [Stripe Checkout] Session created", {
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

/**
 * Wrapper function that creates checkout and redirects
 * Use this when you want automatic redirect after session creation
 */
export async function createCheckoutAndRedirect(
  priceId: string,
): Promise<ActionState<never>> {
  const result = await createCheckoutSession({ priceId });

  if (
    result.success === true &&
    result.data !== null &&
    result.data !== undefined &&
    (result.data.url ?? "").trim() !== ""
  ) {
    redirect(result.data.url);
  }

  return {
    success: false,
    error:
      (result.error ?? "").trim() !== ""
        ? (result.error as string)
        : "Failed to create checkout session",
  };
}

// Schema for customer portal session
const createPortalSessionSchema = z.object({
  returnUrl: z.string().url().optional(),
});

/**
 * Create a Stripe Customer Portal session
 * Allows users to manage their subscription (upgrade, downgrade, cancel)
 */
export const createPortalSession = createSafeAction(
  createPortalSessionSchema,
  async (input, ctx): Promise<{ url: string }> => {
    const { user, db, requestId } = ctx;

    // Verify ownership (user-scoped resource)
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
      // Get customer's Stripe ID from database
      const { profiles } = await import("@/lib/db/schema");
      const { eq } = await import("drizzle-orm");

      const profile = await db.query.profiles.findFirst({
        where: eq(profiles.id, user.id),
      });

      if (!profile || (profile.stripeCustomerId ?? "").trim() === "") {
        throw new Error(
          "No active subscription found. Please subscribe first.",
        );
      }

      const customerId = profile.stripeCustomerId as string;

      // Get origin for return URL
      const headersList = await headers();
      const originHeader = headersList.get("origin") ?? "";
      const origin =
        originHeader.trim() !== ""
          ? originHeader
          : (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");
      const returnUrl =
        (input.returnUrl ?? "").trim() !== ""
          ? (input.returnUrl as string)
          : `${origin}/dashboard/settings`;

      // Create portal session
      const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnUrl,
      });

      logWarn("✅ [Stripe Portal] Session created", {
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

/**
 * Wrapper function that creates portal session and redirects
 */
export async function openCustomerPortal(
  returnUrl?: string,
): Promise<ActionState<never>> {
  const result = await createPortalSession({ returnUrl });

  if (
    result.success === true &&
    result.data !== null &&
    result.data !== undefined &&
    (result.data.url ?? "").trim() !== ""
  ) {
    redirect(result.data.url);
  }

  return {
    success: false,
    error:
      (result.error ?? "").trim() !== ""
        ? (result.error as string)
        : "Failed to open customer portal",
  };
}
