// app/data/google-accounts.ts
import { asc, count, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import type { AccountSyncRow } from "@/lib/locations/account-sync-notices";

export interface GoogleAccountRow extends AccountSyncRow {
  status: "connected" | "disconnected" | "expired";
  /** Locations in NNH that belong to this Google account. */
  locationCount: number;
}

/**
 * Every Google account of a profile, oldest first, with its location count.
 * Never selects tokens: the rows go to the client.
 */
export async function loadGoogleAccountRows(
  profileId: string,
): Promise<GoogleAccountRow[]> {
  return db
    .select({
      id: googleAccounts.id,
      email: googleAccounts.googleEmail,
      status: googleAccounts.status,
      lastLocationsSyncAt: googleAccounts.lastLocationsSyncAt,
      lastSyncLocationCount: googleAccounts.lastSyncLocationCount,
      lastSyncUnimportedCount: googleAccounts.lastSyncUnimportedCount,
      locationCount: count(locations.id),
    })
    .from(googleAccounts)
    .leftJoin(locations, eq(locations.accountId, googleAccounts.id))
    .where(eq(googleAccounts.profileId, profileId))
    .groupBy(googleAccounts.id)
    .orderBy(asc(googleAccounts.createdAt));
}
