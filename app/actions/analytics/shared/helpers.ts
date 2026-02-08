/**
 * Shared helper functions for analytics
 */

import { db } from "@/lib/db";
import { locations, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { isValidUUID } from "@/lib/utils/validation";

/**
 * Verify user owns a location through ownership chain:
 * user → googleAccounts → locations
 *
 * @param database - The database instance (typeof db) to query against
 * @param userId - The user's profile ID to verify ownership
 * @param locationId - The location ID to verify ownership of
 * @returns Promise resolving to { isOwner: boolean; locationId?: string } where isOwner indicates
 *          whether the user owns the location, and locationId is included if owned
 *
 * @example
 * ```ts
 * const { isOwner } = await verifyLocationOwnership(db, user.id, locationId);
 * if (!isOwner) {
 *   return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };
 * }
 * ```
 */
export async function verifyLocationOwnership(
  database: typeof db,
  userId: string,
  locationId: string,
): Promise<{ isOwner: boolean; locationId?: string }> {
  // Validate UUID formats before querying database
  if (!isValidUUID(userId) || !isValidUUID(locationId)) {
    return { isOwner: false };
  }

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
