"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { locationListings } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import {
  LISTING_PLATFORM_IDS,
  normalizeListingUrl,
} from "@/lib/listings/platforms";

const setListingStatusSchema = z.object({
  locationId: z.string().uuid(),
  platform: z.enum(LISTING_PLATFORM_IDS),
  done: z.boolean(),
  listingUrl: z.string().max(2048).optional(),
});

export const setListingStatusAction = createSafeAction(
  setListingStatusSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    if ((await helpers.verifyLocationOwnership(input.locationId)) !== true) {
      throw new UserFacingError(
        "Location not found or you don't have permission to modify it.",
      );
    }

    if (input.done) {
      const normalized = normalizeListingUrl(input.listingUrl);
      if (!normalized.ok) {
        throw new UserFacingError(
          "Enter a full link that starts with https://.",
        );
      }
      await db
        .insert(locationListings)
        .values({
          locationId: input.locationId,
          platform: input.platform,
          listingUrl: normalized.url,
        })
        .onConflictDoUpdate({
          target: [locationListings.locationId, locationListings.platform],
          set: { listingUrl: normalized.url },
        });
    } else {
      await db
        .delete(locationListings)
        .where(
          and(
            eq(locationListings.locationId, input.locationId),
            eq(locationListings.platform, input.platform),
          ),
        );
    }

    revalidatePath(`/dashboard/locations/${input.locationId}/listings`);
    return { platform: input.platform, done: input.done };
  },
);
