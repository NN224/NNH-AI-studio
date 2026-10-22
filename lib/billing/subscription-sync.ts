import type Stripe from "stripe";

/** Statuses that keep paid access (grace statuses included). */
export const ACTIVE_SUBSCRIPTION_STATUSES: ReadonlySet<Stripe.Subscription.Status> =
  new Set<Stripe.Subscription.Status>(["active", "trialing", "past_due"]);

export type SubscriptionSyncAction = "apply" | "downgrade";

/**
 * Decide how to sync a subscription from its CURRENT Stripe status (always
 * re-fetched, never the event payload, so retried stale events cannot
 * resurrect a dead subscription). Ended subscriptions follow the deleted path.
 */
export function subscriptionSyncAction(
  status: Stripe.Subscription.Status,
): SubscriptionSyncAction {
  return status === "canceled" || status === "incomplete_expired"
    ? "downgrade"
    : "apply";
}

/**
 * A second subscription is a paid duplicate only when both it and the one
 * already on the profile still grant access in Stripe. A replacement for an
 * ended subscription is legitimate and must not be cancelled.
 */
export function isDuplicateSubscription(
  incomingStatus: Stripe.Subscription.Status,
  currentStatus: Stripe.Subscription.Status,
): boolean {
  return (
    ACTIVE_SUBSCRIPTION_STATUSES.has(incomingStatus) &&
    ACTIVE_SUBSCRIPTION_STATUSES.has(currentStatus)
  );
}
