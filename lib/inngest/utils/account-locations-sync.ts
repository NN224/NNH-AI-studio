// lib/inngest/utils/account-locations-sync.ts
// Persistence helpers for sync-locations, kept out of that oversized file.
import { and, eq, inArray } from "drizzle-orm";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, locationClaimConflicts } from "@/lib/db/schema";

export interface ClaimConflict {
  googleLocationId: string;
  locationName: string | null;
}

/**
 * Records that a full sync fetched this account's locations from Google,
 * even when Google returned none. The UI and the cooldown treat null as
 * "never synced". `syncedAt` is the run timestamp also written to each
 * location's lastSeenOnGoogleAt, so ownership compares the two exactly.
 * `locationCount` is every location Google returned, owned here or not;
 * `unimportedCount` those with no row for the profile that the customer did
 * not remove (not chosen in the picker, or over the plan cap).
 */
export async function markAccountLocationsSynced(
  accountId: string,
  syncedAt: Date,
  locationCount: number,
  unimportedCount: number,
): Promise<void> {
  await db
    .update(googleAccounts)
    .set({
      lastLocationsSyncAt: syncedAt,
      lastSyncLocationCount: locationCount,
      lastSyncUnimportedCount: unimportedCount,
    })
    .where(eq(googleAccounts.id, accountId));
}

/**
 * Upserts the conflicts found in this run and clears those seen in this run
 * that are no longer conflicts.
 */
export async function saveClaimConflicts(
  profileId: string,
  conflicts: readonly ClaimConflict[],
  seenGoogleLocationIds: ReadonlySet<string>,
): Promise<void> {
  for (const conflict of conflicts) {
    await db
      .insert(locationClaimConflicts)
      .values({
        profileId,
        googleLocationId: conflict.googleLocationId,
        locationName: conflict.locationName,
        detectedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          locationClaimConflicts.profileId,
          locationClaimConflicts.googleLocationId,
        ],
        set: { locationName: conflict.locationName, detectedAt: new Date() },
      });
  }

  const activeConflictIds = new Set(conflicts.map((c) => c.googleLocationId));
  const resolvedConflictIds = Array.from(seenGoogleLocationIds).filter(
    (id) => !activeConflictIds.has(id),
  );
  if (resolvedConflictIds.length === 0) return;

  await db
    .delete(locationClaimConflicts)
    .where(
      and(
        eq(locationClaimConflicts.profileId, profileId),
        inArray(locationClaimConflicts.googleLocationId, resolvedConflictIds),
      ),
    );
}
