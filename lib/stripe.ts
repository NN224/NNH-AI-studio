import Stripe from "stripe";

const stripeKey = process.env.STRIPE_SECRET_KEY;
if (stripeKey === undefined || stripeKey === null || stripeKey === "") {
  throw new Error("Missing STRIPE_SECRET_KEY environment variable");
}

/**
 * Stripe singleton instance for server-side operations
 * Uses latest API version from installed package
 */
export const stripe = new Stripe(stripeKey, {
  apiVersion: "2026-01-28.clover",
  typescript: true,
});
