"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const updateAccountProfileSchema = z.object({
  firstName: z
    .string()
    .max(80, "First name must be at most 80 characters")
    .nullable()
    .optional(),
  lastName: z
    .string()
    .max(80, "Last name must be at most 80 characters")
    .nullable()
    .optional(),
  phone: z
    .string()
    .max(30, "Phone number must be at most 30 characters")
    .regex(
      /^[0-9\s+\-()]*$/,
      "Phone number can only contain digits, spaces, and +, -, (, )",
    )
    .nullable()
    .optional(),
  company: z
    .string()
    .max(120, "Company name must be at most 120 characters")
    .nullable()
    .optional(),
  avatarUrl: z
    .string()
    .max(2048)
    .refine(
      (val) =>
        !val ||
        (val.startsWith("https://") && z.string().url().safeParse(val).success),
      { message: "Avatar URL must use HTTPS" },
    )
    .nullable()
    .optional(),
});

/**
 * The only row this action may touch is the caller's own profile; the id
 * comes from the session, never from the client.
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

export const updateAccountProfile = createSafeAction(
  updateAccountProfileSchema,
  async (input, ctx) => {
    const profileId = await getOwnedProfileId(ctx);
    const updateData: {
      fullName?: string;
      avatarUrl?: string | null;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (input.firstName !== undefined || input.lastName !== undefined) {
      const fullName =
        `${input.firstName ?? ""} ${input.lastName ?? ""}`.trim();
      updateData.fullName = fullName;
    }

    if (input.avatarUrl !== undefined) {
      updateData.avatarUrl = input.avatarUrl || null;
    }

    // Update only the signed-in user's own profile row with Drizzle
    await ctx.db
      .update(profiles)
      .set(updateData)
      .where(eq(profiles.id, profileId));

    // Update Supabase auth user metadata if personal details are provided
    const metadataUpdates: Record<string, unknown> = {};
    if (input.firstName !== undefined)
      metadataUpdates.first_name = input.firstName ?? "";
    if (input.lastName !== undefined)
      metadataUpdates.last_name = input.lastName ?? "";
    if (updateData.fullName !== undefined)
      metadataUpdates.full_name = updateData.fullName;
    if (input.phone !== undefined) metadataUpdates.phone = input.phone ?? "";
    if (input.company !== undefined)
      metadataUpdates.company = input.company ?? "";

    if (Object.keys(metadataUpdates).length > 0) {
      const { error: authError } = await ctx.supabase.auth.updateUser({
        data: metadataUpdates,
      });

      if (authError) {
        throw new Error(authError.message);
      }
    }

    return { success: true };
  },
);
