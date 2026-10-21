"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  extractAvatarStoragePath,
  extractFirstAndLastName,
} from "@/lib/account/profile-helpers";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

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
});

const updateAvatarSchema = z.object({
  base64Data: z.string().min(1, "Image data is required"),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});

const emptyAccountProfileSchema = z
  .union([z.object({}), z.void(), z.undefined()])
  .optional();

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
  async (input, ctx): Promise<{ success: boolean }> => {
    const profileId = await getOwnedProfileId(ctx);
    const firstName = input.firstName?.trim() ?? "";
    const lastName = input.lastName?.trim() ?? "";
    const fullName = `${firstName} ${lastName}`.trim();

    await ctx.db
      .update(profiles)
      .set({
        fullName,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, profileId));

    const { error: authError } = await ctx.supabase.auth.updateUser({
      data: {
        first_name: firstName,
        last_name: lastName,
        full_name: fullName,
      },
    });

    if (authError) {
      throw new Error(authError.message);
    }

    return { success: true };
  },
);

export const getAccountProfileAction = createSafeAction(
  emptyAccountProfileSchema,
  async (
    _input,
    ctx,
  ): Promise<{
    firstName: string;
    lastName: string;
    email: string;
    avatarUrl: string | null;
  }> => {
    const profileId = await getOwnedProfileId(ctx);
    const [profile] = await ctx.db
      .select({
        fullName: profiles.fullName,
        avatarUrl: profiles.avatarUrl,
      })
      .from(profiles)
      .where(eq(profiles.id, profileId))
      .limit(1);

    const meta = (ctx.user.user_metadata ?? {}) as Record<string, unknown>;
    const { firstName, lastName } = extractFirstAndLastName(
      meta,
      profile?.fullName,
    );

    return {
      firstName,
      lastName,
      email: ctx.user.email ?? "",
      avatarUrl: profile?.avatarUrl || null,
    };
  },
);

export const updateAvatarAction = createSafeAction(
  updateAvatarSchema,
  async (input, ctx): Promise<{ avatarUrl: string }> => {
    const profileId = await getOwnedProfileId(ctx);

    const rawBase64 = input.base64Data.replace(/^data:[^;]+;base64,/, "");
    const buffer = Buffer.from(rawBase64, "base64");

    if (buffer.byteLength > MAX_AVATAR_BYTES) {
      throw new Error("Avatar image must be 2 MB or less");
    }

    const extension =
      input.mimeType === "image/png"
        ? "png"
        : input.mimeType === "image/webp"
          ? "webp"
          : "jpg";

    const filePath = `avatars/${ctx.user.id}.${extension}`;

    const [currentProfile] = await ctx.db
      .select({ avatarUrl: profiles.avatarUrl })
      .from(profiles)
      .where(eq(profiles.id, profileId))
      .limit(1);

    const extensions = ["jpg", "jpeg", "png", "webp"];
    const filesToDelete = new Set<string>();

    for (const ext of extensions) {
      const candidate = `avatars/${ctx.user.id}.${ext}`;
      if (candidate !== filePath) {
        filesToDelete.add(candidate);
      }
    }

    const previousStoredPath = extractAvatarStoragePath(
      currentProfile?.avatarUrl,
    );
    if (previousStoredPath && previousStoredPath !== filePath) {
      filesToDelete.add(previousStoredPath);
    }

    if (filesToDelete.size > 0) {
      await ctx.supabase.storage
        .from("avatars")
        .remove(Array.from(filesToDelete));
    }

    const { error: uploadError } = await ctx.supabase.storage
      .from("avatars")
      .upload(filePath, buffer, {
        contentType: input.mimeType,
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Failed to upload avatar: ${uploadError.message}`);
    }

    const {
      data: { publicUrl },
    } = ctx.supabase.storage.from("avatars").getPublicUrl(filePath);

    const avatarUrl = `${publicUrl}?v=${Date.now()}`;

    await ctx.db
      .update(profiles)
      .set({
        avatarUrl,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, profileId));

    return { avatarUrl };
  },
);

export const removeAvatarAction = createSafeAction(
  emptyAccountProfileSchema,
  async (_input, ctx): Promise<{ removed: true }> => {
    const profileId = await getOwnedProfileId(ctx);

    const [currentProfile] = await ctx.db
      .select({ avatarUrl: profiles.avatarUrl })
      .from(profiles)
      .where(eq(profiles.id, profileId))
      .limit(1);

    const extensions = ["jpg", "jpeg", "png", "webp"];
    const filesToDelete = new Set<string>();

    for (const ext of extensions) {
      filesToDelete.add(`avatars/${ctx.user.id}.${ext}`);
    }

    const previousStoredPath = extractAvatarStoragePath(
      currentProfile?.avatarUrl,
    );
    if (previousStoredPath) {
      filesToDelete.add(previousStoredPath);
    }

    if (filesToDelete.size > 0) {
      await ctx.supabase.storage
        .from("avatars")
        .remove(Array.from(filesToDelete));
    }

    await ctx.db
      .update(profiles)
      .set({
        avatarUrl: null,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, profileId));

    return { removed: true };
  },
);
