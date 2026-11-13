// app/data/account-sync-notices.ts
import { count, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import {
  decideAccountSyncNotices,
  type AccountSyncNotices,
} from "@/lib/locations/account-sync-notices";

const NONE: AccountSyncNotices = { pending: [], empty: [], unimported: [] };

/**
 * Per-Google-account notices for the locations page: accounts still being
 * fetched for the first time, synced accounts Google returned nothing for, and
 * accounts with profiles the customer has not imported.
 */
export const getAccountSyncNotices = cache(
  async (): Promise<AccountSyncNotices> => {
    const { userId, isAuthenticated } = await getCachedAuth();
    if (isAuthenticated !== true || (userId ?? "").trim() === "") return NONE;
    const uid = userId as string;

    const [accounts, [owned]] = await Promise.all([
      db
        .select({
          id: googleAccounts.id,
          email: googleAccounts.googleEmail,
          status: googleAccounts.status,
          lastLocationsSyncAt: googleAccounts.lastLocationsSyncAt,
          lastSyncLocationCount: googleAccounts.lastSyncLocationCount,
          lastSyncUnimportedCount: googleAccounts.lastSyncUnimportedCount,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, uid)),
      db
        .select({ n: count() })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(eq(googleAccounts.profileId, uid)),
    ]);

    return decideAccountSyncNotices(accounts, owned?.n ?? 0);
  },
);
