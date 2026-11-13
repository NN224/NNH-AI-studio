// lib/inngest/utils/location-ownership.ts
// Reads and writes for the ownership of a fetched location in sync-locations,
// kept out of that oversized file. The decision itself is
// decideLocationOwnership (lib/locations/claim-guard.ts).
import { and, eq } from "drizzle-orm";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, locations } from "@/lib/db/schema";
import {
  decideLocationOwnership,
  type ExistingLocationOwner,
  type LocationOwnership,
} from "@/lib/locations/claim-guard";

interface ExistingLocation extends ExistingLocationOwner {
  id: string;
  metadata: unknown;
  pausedAt: Date | null;
  isLiveOnGoogle: boolean;
}

/** The stored row for a fetched location, with what decides who writes it. */
export async function resolveExistingLocation(
  googleLocationId: string,
  syncing: { accountId: string; profileId: string },
): Promise<{
  existing: ExistingLocation | null;
  ownership: LocationOwnership;
}> {
  const [existing] = await db
    .select({
      id: locations.id,
      metadata: locations.metadata,
      pausedAt: locations.pausedAt,
      isLiveOnGoogle: locations.isLiveOnGoogle,
      lastSeenOnGoogleAt: locations.lastSeenOnGoogleAt,
      accountId: locations.accountId,
      profileId: googleAccounts.profileId,
      status: googleAccounts.status,
      lastLocationsSyncAt: googleAccounts.lastLocationsSyncAt,
    })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(eq(locations.googleLocationId, googleLocationId))
    .limit(1);

  const row = existing ?? null;
  return { existing: row, ownership: decideLocationOwnership(row, syncing) };
}

/**
 * Updates the row only while it still belongs to `expectedAccountId` (the
 * syncing account, or the owner it takes over from), so two accounts taking
 * over at once cannot both write it. Returns the row id, or null when another
 * account got it first.
 */
export async function updateOwnedLocation(
  googleLocationId: string,
  expectedAccountId: string,
  data: Partial<typeof locations.$inferInsert>,
): Promise<string | null> {
  const [updated] = await db
    .update(locations)
    .set(data)
    .where(
      and(
        eq(locations.googleLocationId, googleLocationId),
        eq(locations.accountId, expectedAccountId),
      ),
    )
    .returning({ id: locations.id });
  return updated?.id ?? null;
}
