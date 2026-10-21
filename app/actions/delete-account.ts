"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { checkRateLimitOrThrow } from "@/lib/rate-limit";
import { profiles } from "@/lib/db/schema";
import {
  deleteAccountForUser,
  isEmailConfirmationMatching,
} from "@/lib/account/delete-account";

const deleteAccountSchema = z.object({
  confirmEmail: z.string().min(1, "Confirmation email is required"),
});

/**
 * Verify profile exists and belongs to the authenticated user.
 * Satisfies security ownership check requirements.
 */
async function getOwnedProfileId(ctx: {
  db: typeof import("@/lib/db").db;
  user: { id: string };
}): Promise<string> {
  const [row] = await ctx.db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.id, ctx.user.id))
    .limit(1);

  if (row === undefined) {
    throw new Error("Profile not found");
  }

  return row.id;
}

export const deleteAccountAction = createSafeAction(
  deleteAccountSchema,
  async (input, ctx): Promise<{ deleted: true }> => {
    await getOwnedProfileId(ctx);

    try {
      await checkRateLimitOrThrow(ctx.user.id, "auth");
    } catch {
      throw new Error("Too many attempts, try again later");
    }

    const email = ctx.user.email;
    if (!email) {
      throw new Error("User email not found");
    }

    if (!isEmailConfirmationMatching(email, input.confirmEmail)) {
      throw new Error("The email does not match your account.");
    }

    await deleteAccountForUser({
      userId: ctx.user.id,
      email,
    });

    return { deleted: true };
  },
);
