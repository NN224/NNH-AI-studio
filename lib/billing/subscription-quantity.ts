import { eq } from "drizzle-orm";
import { stripe } from "@/lib/stripe";
import { db as defaultDb } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import {
  calculateProPrice,
  type BillingInterval,
} from "@/lib/config/subscription-plans";

export interface UpdateSubscriptionQuantityParams {
  profileId: string;
  quantity: number;
  db?: typeof defaultDb;
}

export interface UpdateSubscriptionQuantityResult {
  quantity: number;
  totalCents: number;
  interval: BillingInterval;
  subscriptionId: string;
}

/**
 * Updates the quantity on a user's Stripe subscription item with proration,
 * and updates profiles.paidLocations in the database.
 */
export async function updateSubscriptionQuantity({
  profileId,
  quantity,
  db = defaultDb,
}: UpdateSubscriptionQuantityParams): Promise<UpdateSubscriptionQuantityResult> {
  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.id, profileId),
    columns: { stripeSubscriptionId: true },
  });

  const subscriptionId = (profile?.stripeSubscriptionId ?? "").trim();
  if (subscriptionId === "") {
    throw new Error("No active subscription found. Please subscribe first.");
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
    .where(eq(profiles.id, profileId));

  const interval: BillingInterval =
    item.price.recurring?.interval === "year" ? "year" : "month";

  const totalCents = calculateProPrice(quantity, interval);

  return {
    quantity,
    totalCents,
    interval,
    subscriptionId,
  };
}
