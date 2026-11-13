// lib/locations/claim-guard.ts
// Which Google account of which profile writes a location that a sync fetched.

/** The stored location and its owning Google account, as the sync reads them. */
export interface ExistingLocationOwner {
  profileId: string;
  accountId: string;
  status: "connected" | "disconnected" | "expired";
  /** When the owner account last finished a full location sync. */
  lastLocationsSyncAt: Date | null;
  /** When the owner account last fetched this location from Google. */
  lastSeenOnGoogleAt: Date | null;
}

/**
 * - new: no row yet, insert it.
 * - conflict: another profile manages it, record a claim conflict.
 * - own: the syncing account owns it, update it.
 * - leave: another account of the same profile still owns it; that account's
 *   own sync updates it and fans out its child syncs.
 * - take-over: the owner is no longer valid, the syncing account becomes owner.
 */
export type LocationOwnership =
  | "new"
  | "conflict"
  | "own"
  | "leave"
  | "take-over";

/**
 * An owner stays valid while it is connected and has not finished a full
 * sync after it last saw the location (the sync writes both with one run
 * timestamp, so equal means it saw it in its last run). Unknown dates keep
 * the owner: nothing is taken over before a real sync without the location.
 */
function isOwnerStillValid(owner: ExistingLocationOwner): boolean {
  if (owner.status !== "connected") return false;
  if (owner.lastLocationsSyncAt === null || owner.lastSeenOnGoogleAt === null) {
    return true;
  }
  return (
    owner.lastLocationsSyncAt.getTime() <= owner.lastSeenOnGoogleAt.getTime()
  );
}

export function decideLocationOwnership(
  existing: ExistingLocationOwner | null,
  syncing: { accountId: string; profileId: string },
): LocationOwnership {
  if (existing === null) return "new";
  if (existing.profileId !== syncing.profileId) return "conflict";
  if (existing.accountId === syncing.accountId) return "own";
  return isOwnerStillValid(existing) ? "leave" : "take-over";
}
