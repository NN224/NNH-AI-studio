"use server";

import { z } from "zod";
import { eq, desc } from "drizzle-orm";
import { locationClaimConflicts } from "@/lib/db/schema";
import { createSafeAction, type ActionContext } from "@/lib/safe-action";

export interface LocationClaimConflictRecord {
  googleLocationId: string;
  locationName: string | null;
  detectedAt: Date;
}

export async function getOwnedLocationClaimConflicts(
  db: ActionContext["db"],
  profileId: string,
): Promise<LocationClaimConflictRecord[]> {
  return db
    .select({
      googleLocationId: locationClaimConflicts.googleLocationId,
      locationName: locationClaimConflicts.locationName,
      detectedAt: locationClaimConflicts.detectedAt,
    })
    .from(locationClaimConflicts)
    .where(eq(locationClaimConflicts.profileId, profileId))
    .orderBy(desc(locationClaimConflicts.detectedAt));
}

const getLocationClaimConflictsSchema = z.object({});

export const getLocationClaimConflictsAction = createSafeAction(
  getLocationClaimConflictsSchema,
  async (_input, ctx) => {
    const { db, user } = ctx;
    const conflicts = await getOwnedLocationClaimConflicts(db, user.id);
    return { conflicts };
  },
);
