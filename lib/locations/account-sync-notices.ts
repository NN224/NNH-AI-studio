// lib/locations/account-sync-notices.ts
// Which per-Google-account notice the locations page shows.

export interface AccountSyncRow {
  id: string;
  email: string;
  status: string;
  lastLocationsSyncAt: Date | null;
  locationCount: number;
}

/**
 * Other notices that can explain an account with no locations. Conflicts and
 * removed locations are stored per profile, not per Google account, so any
 * of them means we cannot say an account is truly empty.
 */
export interface AccountNoticeContext {
  hasClaimConflicts: boolean;
  hasRemovedLocations: boolean;
  atLocationLimit: boolean;
}

export interface AccountRef {
  id: string;
  email: string;
}

export interface AccountSyncNotices {
  /** Connected, never synced: its locations are still being fetched. */
  pending: AccountRef[];
  /** Synced, and Google returned no location we could add. */
  empty: AccountRef[];
}

const toRef = ({ id, email }: AccountSyncRow): AccountRef => ({ id, email });

export function decideAccountSyncNotices(
  accounts: readonly AccountSyncRow[],
  ctx: AccountNoticeContext,
): AccountSyncNotices {
  const connected = accounts.filter((a) => a.status === "connected");
  const totalLocations = accounts.reduce((n, a) => n + a.locationCount, 0);
  // With no locations at all, the page's empty state already says so.
  const canClaimEmpty =
    totalLocations > 0 &&
    !ctx.hasClaimConflicts &&
    !ctx.hasRemovedLocations &&
    !ctx.atLocationLimit;

  return {
    pending: connected.filter((a) => a.lastLocationsSyncAt === null).map(toRef),
    empty: canClaimEmpty
      ? connected
          .filter(
            (a) => a.lastLocationsSyncAt !== null && a.locationCount === 0,
          )
          .map(toRef)
      : [],
  };
}
