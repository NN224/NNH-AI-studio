"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { checkRateLimitOrThrow } from "@/lib/rate-limit";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  changePasswordSchema,
  checkUserHasPassword,
  newPasswordSchema,
} from "@/lib/account/password";

const emptySecuritySchema = z
  .union([z.object({}), z.void(), z.undefined()])
  .optional();

/**
 * Verify profile exists and belongs to the authenticated user.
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

export const getAccountSecurityInfoAction = createSafeAction(
  emptySecuritySchema,
  async (
    _input,
    ctx,
  ): Promise<{ hasPassword: boolean; signInMethods: string[] }> => {
    await getOwnedProfileId(ctx);
    return checkUserHasPassword(ctx.user);
  },
);

export const changePasswordAction = createSafeAction(
  changePasswordSchema,
  async (input, ctx): Promise<{ changed: true }> => {
    await getOwnedProfileId(ctx);

    try {
      await checkRateLimitOrThrow(ctx.user.id, "auth");
    } catch {
      throw new Error("Too many attempts, try again later");
    }

    const { hasPassword } = checkUserHasPassword(ctx.user);

    if (hasPassword) {
      if (!input.currentPassword) {
        throw new Error("Current password is required");
      }

      const email = ctx.user.email;
      if (!email) {
        throw new Error("User email not found");
      }

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error("Supabase environment variables are missing");
      }

      const nonPersistingClient = createSupabaseClient(
        supabaseUrl,
        supabaseAnonKey,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        },
      );

      const { error: signInError } =
        await nonPersistingClient.auth.signInWithPassword({
          email,
          password: input.currentPassword,
        });

      if (signInError) {
        throw new Error("Current password is incorrect");
      }
    }

    const { error: updateError } = await ctx.supabase.auth.updateUser({
      password: input.newPassword,
    });

    if (updateError) {
      throw new Error(updateError.message);
    }

    return { changed: true };
  },
);
