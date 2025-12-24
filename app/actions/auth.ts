// app/actions/auth.ts
"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import {
  getAuthUrl,
  exchangeCodeForTokens,
  getGoogleUserInfo,
} from "@/lib/google/auth";

/**
 * Server action to initiate Google OAuth flow
 * Redirects user to Google's authorization page
 */
export async function signInWithGoogleAction(): Promise<never> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const authUrl = getAuthUrl();
  redirect(authUrl);
}

interface HandleGoogleCallbackResult {
  success: boolean;
  error?: string;
}

/**
 * Server action to handle Google OAuth callback
 * Exchanges code for tokens and upserts user data
 */
export async function handleGoogleCallbackAction(
  code: string
): Promise<HandleGoogleCallbackResult> {
  try {
    // 1. Verify user is logged in via Supabase
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "User not authenticated. Please log in first.",
      };
    }

    // 2. Exchange code for tokens
    const tokens = await exchangeCodeForTokens(code);

    if (!tokens.access_token || !tokens.refresh_token) {
      return {
        success: false,
        error: "Failed to obtain tokens from Google.",
      };
    }

    // 3. Get Google user info
    const googleUser = await getGoogleUserInfo(tokens.access_token);

    if (!googleUser.id || !googleUser.email) {
      return {
        success: false,
        error: "Failed to retrieve Google user information.",
      };
    }

    // 4. Calculate token expiration time
    const tokenExpiresAt = tokens.expiry_date
      ? new Date(tokens.expiry_date)
      : null;

    // 5. Upsert into googleAccounts table
    const existingAccount = await db
      .select()
      .from(googleAccounts)
      .where(eq(googleAccounts.googleAccountId, googleUser.id))
      .limit(1);

    if (existingAccount.length > 0) {
      // Update existing account
      await db
        .update(googleAccounts)
        .set({
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          tokenExpiresAt,
          googleEmail: googleUser.email,
          status: "connected",
          updatedAt: new Date(),
        })
        .where(eq(googleAccounts.googleAccountId, googleUser.id));
    } else {
      // Insert new account
      await db.insert(googleAccounts).values({
        profileId: user.id,
        googleAccountId: googleUser.id,
        googleEmail: googleUser.email,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiresAt,
        status: "connected",
      });
    }

    return { success: true };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Google callback error:", errorMessage);
    return {
      success: false,
      error: `Failed to complete Google authentication: ${errorMessage}`,
    };
  }
}
