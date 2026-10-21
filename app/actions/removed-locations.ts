"use server";

import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { removedLocations } from "@/lib/db/schema";
import { createSafeAction, type ActionContext } from "@/lib/safe-action";

export interface RemovedLocationRecord {
  googleLocationId: string;
  locationName: string | null;
  removedAt: Date;
}

/**
 * Helper to fetch removed locations owned by a user profile.
 */
export async function getOwnedRemovedLocations(
  db: ActionContext["db"],
  profileId: string,
): Promise<RemovedLocationRecord[]> {
  return db
    .select({
      googleLocationId: removedLocations.googleLocationId,
      locationName: removedLocations.locationName,
      removedAt: removedLocations.removedAt,
    })
    .from(removedLocations)
    .where(eq(removedLocations.profileId, profileId))
    .orderBy(desc(removedLocations.removedAt));
}

/**
 * Verify ownership of a removed location record.
 */
export async function verifyRemovedLocationOwnership(
  db: ActionContext["db"],
  profileId: string,
  googleLocationId: string,
): Promise<boolean> {
  const existing = await db
    .select({ id: removedLocations.id })
    .from(removedLocations)
    .where(
      and(
        eq(removedLocations.profileId, profileId),
        eq(removedLocations.googleLocationId, googleLocationId),
      ),
    )
    .limit(1);

  return existing.length > 0;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Actions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const getRemovedLocationsSchema = z.void();

export const getRemovedLocationsAction = createSafeAction(
  getRemovedLocationsSchema,
  async (_input, ctx) => {
    const { db, user } = ctx;
    const records = await getOwnedRemovedLocations(db, user.id);
    return records;
  },
);

const restoreRemovedLocationSchema = z.object({
  googleLocationId: z.string().min(1, "Google location ID is required"),
});

export const restoreRemovedLocationAction = createSafeAction(
  restoreRemovedLocationSchema,
  async (input, ctx) => {
    const { db, user, helpers } = ctx;

    const isOwned = await verifyRemovedLocationOwnership(
      db,
      user.id,
      input.googleLocationId,
    );

    if (!isOwned) {
      throw new Error("Removed location not found or access denied");
    }

    await db
      .delete(removedLocations)
      .where(
        and(
          eq(removedLocations.profileId, user.id),
          eq(removedLocations.googleLocationId, input.googleLocationId),
        ),
      );

    // Trigger the same full sync event that the Locations page 'Sync All' uses
    await helpers.triggerEvent("app/sync.all", {
      userId: user.id,
      manual: true,
    });

    revalidatePath("/dashboard/locations");

    return {
      success: true,
      googleLocationId: input.googleLocationId,
    };
  },
);
