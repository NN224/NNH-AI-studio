"use server";

import { z } from "zod";
import { eq, and, desc, count } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  removedLocations,
  profiles,
  locations,
  googleAccounts,
} from "@/lib/db/schema";
import { createSafeAction, type ActionContext } from "@/lib/safe-action";
import { canAddLocation } from "@/lib/config/subscription-plans";
import { UserFacingError } from "@/lib/errors";

export interface RemovedLocationRecord {
  googleLocationId: string;
  locationName: string | null;
  removedAt: Date;
}

/**
 * Helper to fetch removed locations owned by a user profile.
 */
async function getOwnedRemovedLocations(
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
async function verifyRemovedLocationOwnership(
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

    const [profile] = await db
      .select({
        subscriptionTier: profiles.subscriptionTier,
        paidLocations: profiles.paidLocations,
      })
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    const [locationCount] = await db
      .select({ count: count() })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(googleAccounts.profileId, user.id),
          eq(locations.isLiveOnGoogle, true),
        ),
      );

    const currentCount = locationCount?.count ?? 0;

    if (
      !canAddLocation(
        currentCount,
        profile?.subscriptionTier,
        profile?.paidLocations ?? 0,
      )
    ) {
      throw new UserFacingError(
        "Your plan is full. Upgrade to restore this location.",
      );
    }

    await db
      .delete(removedLocations)
      .where(
        and(
          eq(removedLocations.profileId, user.id),
          eq(removedLocations.googleLocationId, input.googleLocationId),
        ),
      );

    // A sync imports only chosen profiles: ask every connected account to
    // import this one; the account whose Google list holds it inserts it.
    const connectedAccounts = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(
        and(
          eq(googleAccounts.profileId, user.id),
          eq(googleAccounts.status, "connected"),
        ),
      );
    await Promise.all(
      connectedAccounts.map((account) =>
        helpers.triggerEvent("app/sync.account_locations", {
          accountId: account.id,
          importGoogleLocationIds: [input.googleLocationId],
        }),
      ),
    );

    revalidatePath("/dashboard/locations");

    return {
      success: true,
      googleLocationId: input.googleLocationId,
    };
  },
);
