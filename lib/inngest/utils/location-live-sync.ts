// lib/inngest/utils/location-live-sync.ts
// Live-on-Google bookkeeping and child fan-out for sync-locations, kept out
// of that oversized file.
import { inArray } from "drizzle-orm";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { locations } from "@/lib/db/schema";
import type { InngestEvents } from "../client";
import { locationSyncSkipReason } from "@/lib/locations/google-live";
import { rebalancePausedLocations } from "@/lib/locations/pause";

export interface SyncedLocation {
  id: string;
  googleLocationId: string;
  /** A string after step serialisation. */
  pausedAt: Date | string | null;
  isLiveOnGoogle: boolean;
}

/**
 * Columns to write for the live flag on an upsert. `previous` is the stored
 * flag, null for a new row. A location that just went live is parked paused
 * so the rebalance decides whether the plan has room for it; any change of
 * the flag on an existing row asks for that rebalance.
 */
export function liveStatusFields(
  previous: boolean | null,
  isLive: boolean,
  now: Date,
): { fields: { isLiveOnGoogle: boolean; pausedAt?: Date }; changed: boolean } {
  const changed = previous !== null && previous !== isLive;
  return {
    fields:
      changed && isLive
        ? { isLiveOnGoogle: true, pausedAt: now }
        : { isLiveOnGoogle: isLive },
    changed,
  };
}

/**
 * Re-applies the plan cap after a location went live or stopped being live,
 * then returns the synced locations with their states after the rebalance.
 */
export async function rebalanceAfterLiveChange(
  profileId: string,
  synced: readonly SyncedLocation[],
): Promise<SyncedLocation[]> {
  await rebalancePausedLocations(profileId);
  if (synced.length === 0) return [];

  const rows = await db
    .select({
      id: locations.id,
      pausedAt: locations.pausedAt,
      isLiveOnGoogle: locations.isLiveOnGoogle,
    })
    .from(locations)
    .where(
      inArray(
        locations.id,
        synced.map((loc) => loc.id),
      ),
    );
  const stateById = new Map(rows.map((row) => [row.id, row]));

  return synced.map((loc) => {
    const state = stateById.get(loc.id);
    return state === undefined
      ? loc
      : {
          ...loc,
          pausedAt: state.pausedAt,
          isLiveOnGoogle: state.isLiveOnGoogle,
        };
  });
}

type ChildSyncName =
  | "app/sync.location_reviews"
  | "app/sync.location_media"
  | "app/sync.location_dna"
  | "resource/posts.sync";
type ChildSyncEvent = {
  [K in ChildSyncName]: { name: K; data: InngestEvents[K]["data"] };
}[ChildSyncName];

/** Review, media, DNA and posts syncs for the live, active locations only. */
export function buildChildSyncEvents(
  accountId: string,
  synced: readonly SyncedLocation[],
): { events: ChildSyncEvent[]; activeCount: number } {
  // sync-locations returns before the fan-out for a demo account.
  const active = synced.filter(
    (loc) => locationSyncSkipReason(loc, false) === null,
  );
  const events = active.flatMap((loc): ChildSyncEvent[] => [
    {
      name: "app/sync.location_reviews" as const,
      data: { locationId: loc.id, accountId },
    },
    {
      name: "app/sync.location_media" as const,
      data: { locationId: loc.id, accountId },
    },
    {
      name: "app/sync.location_dna" as const,
      data: {
        locationId: loc.id,
        googleLocationId: loc.googleLocationId,
        accountId,
      },
    },
    { name: "resource/posts.sync" as const, data: { locationId: loc.id } },
  ]);
  return { events, activeCount: active.length };
}
