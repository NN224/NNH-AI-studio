import { cache } from "react";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locationListings, locations } from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import { isValidUUID } from "@/lib/utils/validation";

export interface LocationListingItem {
  platform: string;
  listingUrl: string | null;
}

/** Platforms marked done for a location the signed-in user owns; empty otherwise. */
export const getLocationListings = cache(
  async (locationId: string): Promise<LocationListingItem[]> => {
    if (!isValidUUID(locationId)) return [];

    const { userId, isAuthenticated } = await getCachedAuth();
    if (isAuthenticated !== true || (userId ?? "").trim() === "") return [];

    // The join scopes the rows to the current user's own locations.
    return db
      .select({
        platform: locationListings.platform,
        listingUrl: locationListings.listingUrl,
      })
      .from(locationListings)
      .innerJoin(locations, eq(locationListings.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(locationListings.locationId, locationId),
          eq(googleAccounts.profileId, userId as string),
        ),
      );
  },
);
