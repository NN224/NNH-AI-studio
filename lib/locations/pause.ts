import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, profiles } from "@/lib/db/schema";
import { getMaxLocations } from "@/lib/config/subscription-plans";
import { logger } from "@/lib/logger";

/**
 * Pure helper to partition ordered location IDs into keep (active) and pause sets.
 * When max is Infinity or exceeds the number of locations, all locations are kept.
 */
export function selectLocationsToPause(
  locationIdsOldestFirst: string[],
  max: number,
): { keep: string[]; pause: string[] } {
  if (max === Infinity || max >= locationIdsOldestFirst.length) {
    return {
      keep: [...locationIdsOldestFirst],
      pause: [],
    };
  }

  const safeMax = Math.max(0, max);
  return {
    keep: locationIdsOldestFirst.slice(0, safeMax),
    pause: locationIdsOldestFirst.slice(safeMax),
  };
}

/**
 * Rebalances paused locations for a profile based on plan entitlements:
 * The oldest `max` locations stay active (paused_at = null); remaining locations get paused (paused_at = now()).
 * Uses a single database transaction.
 */
export async function rebalancePausedLocations(
  profileId: string,
): Promise<{ paused: number; resumed: number }> {
  return db.transaction(async (tx) => {
    const profile = await tx.query.profiles.findFirst({
      where: eq(profiles.id, profileId),
      columns: {
        subscriptionTier: true,
        paidLocations: true,
      },
    });

    if (!profile) {
      logger.warn({
        action: "rebalancePausedLocations",
        message: "Profile not found",
        profileId,
      });
      return { paused: 0, resumed: 0 };
    }

    const max = getMaxLocations(profile.subscriptionTier, profile.paidLocations);

    const userLocations = await tx
      .select({
        id: locations.id,
        pausedAt: locations.pausedAt,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(eq(googleAccounts.profileId, profileId))
      .orderBy(asc(locations.createdAt), asc(locations.id));

    const locationIds = userLocations.map((loc) => loc.id);
    const { keep, pause } = selectLocationsToPause(locationIds, max);

    const keepSet = new Set(keep);
    const pauseSet = new Set(pause);

    const toResume = userLocations
      .filter((loc) => keepSet.has(loc.id) && loc.pausedAt !== null)
      .map((loc) => loc.id);

    const toPause = userLocations
      .filter((loc) => pauseSet.has(loc.id) && loc.pausedAt === null)
      .map((loc) => loc.id);

    const now = new Date();

    if (toResume.length > 0) {
      await tx
        .update(locations)
        .set({ pausedAt: null, updatedAt: now })
        .where(inArray(locations.id, toResume));
    }

    if (toPause.length > 0) {
      await tx
        .update(locations)
        .set({ pausedAt: now, updatedAt: now })
        .where(inArray(locations.id, toPause));
    }

    logger.info({
      action: "rebalancePausedLocations",
      profileId,
      maxAllowed: max === Infinity ? "Infinity" : max,
      totalLocations: userLocations.length,
      resumed: toResume.length,
      paused: toPause.length,
    });

    return {
      paused: toPause.length,
      resumed: toResume.length,
    };
  });
}
