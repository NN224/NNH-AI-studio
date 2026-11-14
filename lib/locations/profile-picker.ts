// lib/locations/profile-picker.ts
// What the profile picker shows for each Google profile and what its import
// action accepts. Pure: shared by the dialog and the server action.
import type { GoogleLocation } from "@/lib/google/api-client";
import { isGoogleLocationLive } from "@/lib/locations/google-live";

/**
 * - available: nobody on NNH manages it; it can be imported.
 * - imported: already a location of this customer (under any of their accounts).
 * - managed_elsewhere: another NNH customer manages it.
 */
type ProfileState = "available" | "imported" | "managed_elsewhere";

export interface PickerProfile {
  googleLocationId: string;
  title: string;
  address: string | null;
  category: string | null;
  isLive: boolean;
  state: ProfileState;
}

type ListedLocation = Pick<
  GoogleLocation,
  "name" | "title" | "storefrontAddress" | "categories"
> & { metadata?: unknown };

function formatAddress(
  address: GoogleLocation["storefrontAddress"],
): string | null {
  const parts = [
    ...(address?.addressLines ?? []),
    address?.locality,
    address?.administrativeArea,
  ].filter((part): part is string => (part ?? "") !== "");
  return parts.length > 0 ? parts.join(", ") : null;
}

/** `ownerProfileId` is the profile whose location row has this Google id, if any. */
export function toPickerProfile(
  loc: ListedLocation,
  ownerProfileId: string | undefined,
  profileId: string,
): PickerProfile {
  const state: ProfileState =
    ownerProfileId === undefined
      ? "available"
      : ownerProfileId === profileId
        ? "imported"
        : "managed_elsewhere";
  return {
    googleLocationId: loc.name ?? "",
    title: (loc.title ?? "") !== "" ? (loc.title as string) : (loc.name ?? ""),
    address: formatAddress(loc.storefrontAddress),
    category: loc.categories?.primaryCategory?.displayName ?? null,
    isLive: isGoogleLocationLive(loc.metadata),
    state,
  };
}

/** Live locations the plan still has room for; null = unlimited. */
export function roomLeft(max: number | null, liveCount: number): number | null {
  return max === null ? null : Math.max(0, max - liveCount);
}

/**
 * Whether a row's checkbox is enabled. Not-live profiles never count toward
 * the cap; a chosen row stays enabled so it can be unchosen.
 */
export function isProfileSelectable(
  profile: Pick<PickerProfile, "isLive" | "state">,
  ctx: { selected: boolean; liveSelected: number; room: number | null },
): boolean {
  if (profile.state !== "available") return false;
  if (!profile.isLive || ctx.selected || ctx.room === null) return true;
  return ctx.liveSelected < ctx.room;
}

interface AccountSelection {
  accountId: string;
  googleLocationIds: string[];
}

type ImportValidation =
  | {
      ok: true;
      /** What is left to import; empty when every choice is already here. */
      byAccount: AccountSelection[];
      alreadyImported: number;
    }
  | {
      ok: false;
      error:
        | "empty"
        | "account_not_owned"
        | "account_unavailable"
        | "not_available"
        | "over_limit";
    };

/**
 * Checks a picker selection against a fresh listing of each account. A
 * profile reachable from two accounts is imported once, from the first.
 * `listings` holds null for an account whose listing failed.
 */
export function validateImportSelection(input: {
  selections: readonly AccountSelection[];
  ownedAccountIds: ReadonlySet<string>;
  listings: ReadonlyMap<string, readonly PickerProfile[] | null>;
  room: number | null;
}): ImportValidation {
  const seen = new Set<string>();
  const byAccount: AccountSelection[] = [];
  let liveChosen = 0;
  let alreadyImported = 0;

  for (const selection of input.selections) {
    if (!input.ownedAccountIds.has(selection.accountId)) {
      return { ok: false, error: "account_not_owned" };
    }
    const listing = input.listings.get(selection.accountId) ?? null;
    if (listing === null) return { ok: false, error: "account_unavailable" };

    const fresh = [...new Set(selection.googleLocationIds)].filter(
      (id) => !seen.has(id),
    );
    const toImport: string[] = [];
    for (const id of fresh) {
      const profile = listing.find((p) => p.googleLocationId === id);
      seen.add(id);
      // Already this customer's (an account's first sync imports its only
      // profile while the picker still lists it): done, not an error.
      if (profile?.state === "imported") {
        alreadyImported++;
        continue;
      }
      if (profile?.state !== "available") {
        return { ok: false, error: "not_available" };
      }
      if (profile.isLive) liveChosen++;
      toImport.push(id);
    }
    if (toImport.length > 0) {
      byAccount.push({
        accountId: selection.accountId,
        googleLocationIds: toImport,
      });
    }
  }

  if (byAccount.length === 0 && alreadyImported === 0) {
    return { ok: false, error: "empty" };
  }
  if (input.room !== null && liveChosen > input.room) {
    return { ok: false, error: "over_limit" };
  }
  return { ok: true, byAccount, alreadyImported };
}
