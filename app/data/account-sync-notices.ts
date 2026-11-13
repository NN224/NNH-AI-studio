// app/data/account-sync-notices.ts
import { cache } from "react";
import { loadGoogleAccountRows } from "@/app/data/google-accounts";
import { getCachedAuth } from "@/lib/auth";
import {
  decideAccountSyncNotices,
  type AccountSyncNotices,
} from "@/lib/locations/account-sync-notices";

const NONE: AccountSyncNotices = {
  pending: [],
  empty: [],
  unimported: [],
  notConnected: [],
};

/**
 * Per-Google-account notices for the locations page: accounts still being
 * fetched for the first time, synced accounts Google returned nothing for, and
 * accounts with profiles the customer has not imported.
 */
export const getAccountSyncNotices = cache(
  async (): Promise<AccountSyncNotices> => {
    const { userId, isAuthenticated } = await getCachedAuth();
    if (isAuthenticated !== true || (userId ?? "").trim() === "") return NONE;
    const accounts = await loadGoogleAccountRows(userId as string);
    const owned = accounts.reduce((sum, a) => sum + a.locationCount, 0);

    return decideAccountSyncNotices(accounts, owned);
  },
);
