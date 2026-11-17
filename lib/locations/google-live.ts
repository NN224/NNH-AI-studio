/**
 * Whether Google reports a Business Profile as live for its manager.
 *
 * Google sets `metadata.hasVoiceOfMerchant` to true only when the manager's
 * edits and replies reach the public profile. Missing or false means the
 * profile is not live: usually verification is required, but a suspended or
 * disabled profile looks the same, so the product never claims which.
 */
export function isGoogleLocationLive(metadata: unknown): boolean {
  return (
    typeof metadata === "object" &&
    metadata !== null &&
    (metadata as { hasVoiceOfMerchant?: unknown }).hasVoiceOfMerchant === true
  );
}

/** English text of action_errors.not_live_on_google (translated by the safe-action wrapper). */
export const NOT_LIVE_ON_GOOGLE_ERROR =
  "This profile needs verification on Google before it can be managed here.";

/**
 * Why a background job must leave this location alone, or null when it may
 * run. Step results arrive serialised, so pausedAt may be a string.
 * `isDemoAccount` is google_accounts.is_demo of the location's account: a demo
 * account has no Google connection, so no job may run for it.
 */
export function locationSyncSkipReason(
  location: {
    pausedAt: Date | string | null;
    isLiveOnGoogle: boolean;
  },
  isDemoAccount: boolean,
): "demo_account" | "not_live_on_google" | "paused" | null {
  if (isDemoAccount) return "demo_account";
  if (!location.isLiveOnGoogle) return "not_live_on_google";
  return location.pausedAt !== null ? "paused" : null;
}
