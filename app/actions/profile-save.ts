"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import {
  profileChangesSchema,
  type ProfileSaveResult,
} from "@/lib/profile/profile-changes-schema";
import { applyProfileChanges } from "@/lib/profile/apply-profile-changes";

const saveProfileChangesSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  changes: profileChangesSchema,
});

export const saveProfileChanges = createSafeAction(
  saveProfileChangesSchema,
  async (input, ctx): Promise<ProfileSaveResult> => {
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error(
        "Location not found or you don't have permission to update it.",
      );
    }

    return applyProfileChanges({
      db: ctx.db,
      userId: ctx.user.id,
      locationId: input.locationId,
      changes: input.changes,
    });
  },
);
