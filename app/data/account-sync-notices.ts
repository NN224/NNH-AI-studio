// app/data/account-sync-notices.ts
import { count, eq, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import {
  googleAccounts,
  locationClaimConflicts,
  removedLocations,
} from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import { getLocationLimit } from "@/app/data/location-limit";
import {
  decideAccountSyncNotices,
  type AccountSyncNotices,
} from "@/lib/locations/account-sync-notices";

const NONE: AccountSyncNotices = { pending: [], empty: [] };

/**
 * Per-Google-account notices for the locations page: accounts still being
 * fetched for the first time, and synced accounts with no locations.
 */
export const getAccountSyncNotices = cache(
  async (): Promise<AccountSyncNotices> => {
    const { userId, isAuthenticated } = await getCachedAuth();
    if (isAuthenticated !== true || (userId ?? "").trim() === "") return NONE;
    const uid = userId as string;

    const [accounts, [conflicts], [removed], limit] = await Promise.all([
      db
        .select({
          id: googleAccounts.id,
          email: googleAccounts.googleEmail,
          status: googleAccounts.status,
          lastLocationsSyncAt: googleAccounts.lastLocationsSyncAt,
          locationCount: sql<number>`(SELECT COUNT(*)::int FROM locations WHERE locations.account_id = ${googleAccounts.id})`,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, uid)),
      db
        .select({ n: count() })
        .from(locationClaimConflicts)
        .where(eq(locationClaimConflicts.profileId, uid)),
      db
        .select({ n: count() })
        .from(removedLocations)
        .where(eq(removedLocations.profileId, uid)),
      getLocationLimit(),
    ]);

    return decideAccountSyncNotices(
      accounts.map((a) => ({ ...a, locationCount: Number(a.locationCount) })),
      {
        hasClaimConflicts: (conflicts?.n ?? 0) > 0,
        hasRemovedLocations: (removed?.n ?? 0) > 0,
        // Same condition as LocationLimitNotice.
        atLocationLimit:
          limit !== null && limit.max !== null && limit.connected >= limit.max,
      },
    );
  },
);
