// lib/locations/account-sync-notices.ts
// Which per-Google-account notice the locations page shows.

export interface AccountSyncRow {
  id: string;
  email: string;
  status: string;
  lastLocationsSyncAt: Date | null;
  /** Locations Google returned in the account's last full sync; null = unknown. */
  lastSyncLocationCount: number | null;
  /** Of those, profiles not imported here (not chosen, or over the cap); null = unknown. */
  lastSyncUnimportedCount: number | null;
  /** Profiles this NNH account holds under the Google account. */
  locationCount: number;
}

export interface AccountRef {
  id: string;
  email: string;
}

export interface AccountSyncNotices {
  /** Connected, never synced: its locations are still being fetched. */
  pending: AccountRef[];
  /** Synced, and Google returned no location at all for it. */
  empty: AccountRef[];
  /** Synced, with profiles the customer has not imported: opens the picker. */
  unimported: Array<AccountRef & { count: number }>;
  /** Disconnected or expired, with profiles here that no longer sync or publish. */
  notConnected: Array<AccountRef & { count: number }>;
}

const toRef = ({ id, email }: AccountSyncRow): AccountRef => ({ id, email });

/**
 * The count is what Google returned, shared, conflicting, removed and
 * over-limit locations included, so 0 means the account really has none.
 * `profileLocationCount` is every location the profile has: with none, the
 * page's empty state already says so.
 */
export function decideAccountSyncNotices(
  accounts: readonly AccountSyncRow[],
  profileLocationCount: number,
): AccountSyncNotices {
  const connected = accounts.filter((a) => a.status === "connected");

  return {
    pending: connected.filter((a) => a.lastLocationsSyncAt === null).map(toRef),
    empty:
      profileLocationCount > 0
        ? connected
            .filter(
              (a) =>
                a.lastLocationsSyncAt !== null && a.lastSyncLocationCount === 0,
            )
            .map(toRef)
        : [],
    unimported: connected
      .filter(
        (a) =>
          a.lastLocationsSyncAt !== null &&
          (a.lastSyncUnimportedCount ?? 0) > 0,
      )
      .map((a) => ({ ...toRef(a), count: a.lastSyncUnimportedCount ?? 0 })),
    notConnected: accounts
      .filter((a) => a.status !== "connected" && a.locationCount > 0)
      .map((a) => ({ ...toRef(a), count: a.locationCount })),
  };
}
