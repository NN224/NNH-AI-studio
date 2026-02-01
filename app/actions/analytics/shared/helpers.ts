/**
 * Shared helper functions for analytics
 */

import { db } from "@/lib/db";
import { locations, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

/**
 * Verify user owns a location through ownership chain:
 * user → googleAccounts → locations
 */
export async function verifyLocationOwnership(
  database: typeof db,
  userId: string,
  locationId: string,
): Promise<{ isOwner: boolean; locationId?: string }> {
  const result = await database
    .select({ locationId: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  return result.length === 0
    ? { isOwner: false }
    : { isOwner: true, locationId: result[0].locationId };
}
