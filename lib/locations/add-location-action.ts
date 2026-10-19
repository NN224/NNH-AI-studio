/**
 * Decides what the single "Add location" button on the Locations page does,
 * from the account's state. One button, one destination per state: a button
 * that always opened onboarding re-ran a full sync for accounts at their plan
 * limit and reported success without adding anything.
 */

export type GoogleConnection = "none" | "connected" | "expired";

export interface AddLocationState {
  google: GoogleConnection;
  /** Locations the account already has. */
  connected: number;
  /** Plan cap; null means unlimited. */
  max: number | null;
  plan: "free" | "pro" | "agency";
  hasStripeCustomer: boolean;
}

export type AddLocationKind =
  | "connect"
  | "reconnect"
  | "import"
  | "upgrade"
  | "add_to_plan"
  | "contact";

export interface AddLocationAction {
  kind: AddLocationKind;
  href: string;
}

export function resolveAddLocationAction(
  state: AddLocationState,
): AddLocationAction {
  if (state.google === "none") {
    return { kind: "connect", href: "/onboarding" };
  }
  if (state.google === "expired") {
    return { kind: "reconnect", href: "/dashboard/settings?tab=connected" };
  }
  if (state.max === null || state.connected < state.max) {
    return { kind: "import", href: "/onboarding?add=true" };
  }
  if (state.plan === "free") {
    return { kind: "upgrade", href: "/pricing" };
  }
  // Paid and full: Stripe customers raise their location count in billing;
  // hand-granted plans have no subscription to change, so they ask us.
  return state.hasStripeCustomer
    ? { kind: "add_to_plan", href: "/dashboard/settings?tab=billing" }
    : { kind: "contact", href: "/contact" };
}
