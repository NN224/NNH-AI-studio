// app/actions/auth.ts
"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, profiles } from "@/lib/db/schema";
import { createSafeAction, createPublicAction } from "@/lib/safe-action";
import {
  exchangeCodeForTokens,
  getGoogleRedirectUri,
  getGoogleUserInfo,
} from "@/lib/google/auth";
import { getAppUrl } from "@/lib/utils";
import { checkRateLimitOrThrow, getClientIp } from "@/lib/rate-limit";
import { logError, logger } from "@/lib/logger";
import { selectPreferredGoogleAccount } from "@/lib/auth/google-account-utils";
import { connectGoogleAccountAndSync } from "@/lib/google/connected-account";
import { disconnectGoogleAccounts } from "@/lib/google/disconnect-account";
import { UserFacingError } from "@/lib/errors";
import {
  loadGoogleAccountRows,
  type GoogleAccountRow,
} from "@/app/data/google-accounts";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Ownership Verification
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Verify user ownership (user-scoped resource)
 * Auth actions are user-scoped, so ownership is implicit via auth
 */
function verifyOwnership(userId: string): boolean {
  return Boolean(userId); // Auth is handled by createSafeAction
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Email/Password Authentication (Public Actions - No Auth Required)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Login Schema
 * Note: Password validation matches signup requirements (8 chars minimum)
 */
const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

/**
 * Login Action (Public - No Auth Required)
 *
 * Returns success state - client handles redirect
 * Rate limited: 10 attempts per 15 minutes per email + client IP to prevent brute force
 */
export const loginAction = createPublicAction(
  loginSchema,
  async (input, ctx) => {
    // Rate limit by email + IP: keying on email alone lets anyone lock out a real user
    const clientIp = getClientIp(
      new Request("http://internal", { headers: await headers() }),
    );
    await checkRateLimitOrThrow(
      `${input.email.toLowerCase()}:${clientIp}`,
      "login",
    );

    const { error } = await ctx.supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

    if (error) {
      throw new Error(error.message);
    }

    // Revalidate layout to update auth state
    revalidatePath("/", "layout");

    // ✅ Return success - client will handle redirect
    return {
      success: true,
      message: "Login successful!",
    };
  },
);

/**
 * Forgot Password Schema
 */
const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

/**
 * Forgot Password Action (Public - No Auth Required)
 *
 * Sends password reset email via Supabase
 * Rate limited: 5 requests per 15 minutes per email to prevent spam
 */
export const forgotPasswordAction = createPublicAction(
  forgotPasswordSchema,
  async (input, ctx) => {
    // Rate limit by email to prevent spam attacks
    await checkRateLimitOrThrow(input.email.toLowerCase(), "auth");

    const { error } = await ctx.supabase.auth.resetPasswordForEmail(
      input.email,
      {
        redirectTo: `${getAppUrl()}/reset-password`,
      },
    );

    if (error) {
      // Don't reveal if email exists or not for security
      logError("[Auth] Reset password error:", error.message);
    }

    // Always return success to prevent email enumeration
    return {
      success: true,
      message:
        "If an account exists with this email, you will receive a password reset link.",
    };
  },
);

/**
 * Update Password Schema
 */
const updatePasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain uppercase, lowercase, and number",
    ),
});

/**
 * Update Password Action (Public - Uses session from reset link)
 *
 * Updates user password after clicking reset link
 */
export const updatePasswordAction = createPublicAction(
  updatePasswordSchema,
  async (input, ctx) => {
    const { error } = await ctx.supabase.auth.updateUser({
      password: input.password,
    });

    if (error) {
      throw new Error(error.message);
    }

    return {
      success: true,
      message: "Password updated successfully!",
    };
  },
);

/**
 * Signup Schema
 */
const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain uppercase, lowercase, and number",
    ),
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
});

/**
 * Signup Action (Public - No Auth Required)
 *
 * Returns success state - client handles redirect/confirmation
 */
export const signupAction = createPublicAction(
  signupSchema,
  async (input, ctx) => {
    const { data, error } = await ctx.supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: `${getAppUrl()}/auth/supabase`,
        data: {
          full_name: input.fullName,
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    // DEV: Log confirmation details for development
    if (
      process.env.NODE_ENV === "development" &&
      data !== null &&
      data !== undefined &&
      data.user !== null &&
      data.user !== undefined
    ) {
      logger.info({
        action: "signup_dev_info",
        email: input.email,
        userId: data.user.id,
        emailConfirmed:
          data.user.email_confirmed_at !== null &&
          data.user.email_confirmed_at !== undefined
            ? "Yes"
            : "No",
        redirectUrl: `${getAppUrl()}/auth/supabase`,
      });
      if (
        data.user.email_confirmed_at === null ||
        data.user.email_confirmed_at === undefined
      ) {
        logger.warn({
          action: "signup_email_confirmation_required",
          message:
            "Check Supabase Dashboard: Authentication → Users → Copy confirmation link",
        });
      }
    }

    return {
      success: true,
      message:
        "Account created! Please check your email to verify your account.",
      email: input.email,
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Google Business Profile OAuth
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Handle Google OAuth Callback
 *
 * Called after user authorizes app via Google OAuth
 */
const googleCallbackSchema = z.object({
  code: z.string().min(1, "Authorization code is required"),
});

export const handleGoogleCallbackAction = createSafeAction(
  googleCallbackSchema,
  async (input, ctx) => {
    // Verify ownership (user-scoped resource)
    if (verifyOwnership(ctx.user.id) !== true) {
      throw new Error("Unauthorized");
    }

    const startTime = Date.now();

    logger.info({
      action: "google_callback_start",
      requestId: ctx.requestId,
      userId: ctx.user.id,
    });

    // Exchange code for tokens
    const tokens = await exchangeCodeForTokens(
      input.code,
      getGoogleRedirectUri(await getDevRequestOrigin()),
    );

    if (
      (tokens.access_token ?? "") === "" ||
      (tokens.refresh_token ?? "") === ""
    ) {
      throw new Error("Failed to obtain tokens from Google.");
    }

    // Get Google user info
    const googleUser = await getGoogleUserInfo(tokens.access_token!);

    const googleAccountId = googleUser.id;
    const googleEmail = googleUser.email;

    if (
      typeof googleAccountId !== "string" ||
      googleAccountId === "" ||
      typeof googleEmail !== "string" ||
      googleEmail === ""
    ) {
      throw new Error("Failed to retrieve Google user information.");
    }

    const tokenExpiresAt =
      tokens.expiry_date !== null &&
      tokens.expiry_date !== undefined &&
      !Number.isNaN(tokens.expiry_date)
        ? new Date(tokens.expiry_date)
        : null;

    // Reconnects or adds the account, then starts its location sync.
    await connectGoogleAccountAndSync(ctx, {
      googleAccountId,
      googleEmail,
      accessToken: tokens.access_token!,
      refreshToken: tokens.refresh_token!,
      tokenExpiresAt,
    });

    // Revalidate relevant paths
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");

    logger.info({
      action: "google_callback_success",
      userId: ctx.user.id,
      googleEmail: googleUser.email,
      duration: Date.now() - startTime,
      requestId: ctx.requestId,
    });

    return {
      success: true,
      message: "Google account connected successfully!",
      googleEmail: googleUser.email,
    };
  },
);

/**
 * Get Google Connection Status
 *
 * Returns current connection status for authenticated user
 */
const getConnectionStatusSchema = z.void();

export const getGoogleConnectionStatusAction = createSafeAction(
  getConnectionStatusSchema,
  async (_input, ctx) => {
    // Verify ownership (user-scoped resource)
    if (verifyOwnership(ctx.user.id) !== true) {
      throw new Error("Unauthorized");
    }

    const accounts = await ctx.db
      .select()
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, ctx.user.id))
      .limit(20);

    const data = selectPreferredGoogleAccount(accounts);

    if (data === null || data === undefined || data.status !== "connected") {
      return {
        isConnected: false,
        status:
          data?.status !== null && data?.status !== undefined
            ? data.status
            : "disconnected",
        email: null,
        lastSyncAt: data?.updatedAt ?? null,
      };
    }

    return {
      isConnected: true,
      email: data.googleEmail,
      lastSyncAt: data.updatedAt,
      status: "connected",
    };
  },
);

/**
 * List the customer's Google accounts for the settings card: each with its
 * status, last location sync and how many NNH locations it holds. No tokens.
 */
export const listGoogleAccountsAction = createSafeAction(
  z.void(),
  async (_input, ctx): Promise<GoogleAccountRow[]> => {
    if (verifyOwnership(ctx.user.id) !== true) {
      throw new Error("Unauthorized");
    }
    return loadGoogleAccountRows(ctx.user.id);
  },
);

/**
 * Disconnect Google Account
 *
 * With accountId: only that account of the user. Without: every account of
 * the user. Marks them disconnected and clears tokens (keeps historical data).
 */
const disconnectGoogleSchema = z
  .object({ accountId: z.string().uuid().optional() })
  .or(z.void());

export const disconnectGoogleAction = createSafeAction(
  disconnectGoogleSchema,
  async (input, ctx) => {
    // Verify ownership (user-scoped resource)
    if (verifyOwnership(ctx.user.id) !== true) {
      throw new Error("Unauthorized");
    }

    const startTime = Date.now();
    const accountId = input?.accountId;
    logger.info({
      action: "disconnect_google_start",
      requestId: ctx.requestId,
      userId: ctx.user.id,
      accountId,
    });

    // Scoped to the user: another user's id finds nothing and changes nothing.
    const disconnected = await disconnectGoogleAccounts(ctx.user.id, accountId);
    if (accountId !== undefined && disconnected === 0) {
      throw new UserFacingError("Google account not found");
    }

    // Revalidate root layout, settings, and locations
    revalidatePath("/", "layout");
    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/locations");

    logger.info({
      action: "disconnect_google_success",
      userId: ctx.user.id,
      accountId,
      disconnected,
      duration: Date.now() - startTime,
      requestId: ctx.requestId,
    });

    return {
      success: true,
      message: "Google account disconnected successfully",
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Onboarding Completion
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const completeOnboardingSchema = z.void();

export const completeOnboardingAction = createSafeAction(
  completeOnboardingSchema,
  async (_input, ctx) => {
    // Verify ownership (user-scoped resource)
    if (verifyOwnership(ctx.user.id) !== true) {
      throw new Error("Unauthorized");
    }

    await ctx.db
      .update(profiles)
      .set({ onboardingCompleted: true, updatedAt: new Date() })
      .where(eq(profiles.id, ctx.user.id));

    revalidatePath("/dashboard");

    return { success: true as const };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Business Type Selection (Onboarding Step 1)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Valid business types for onboarding
 * These map to specific AI behavior and DNA settings
 */
const VALID_BUSINESS_TYPES = [
  "medical",
  "restaurant",
  "retail",
  "services",
  "other",
] as const;

const setBusinessTypeSchema = z.object({
  businessType: z.enum(VALID_BUSINESS_TYPES, {
    message: "Please select a valid business type",
  }),
});

/**
 * Save user's preferred business type during onboarding
 * This affects:
 * - AI response strategies (medical_safe for clinics)
 * - DNA default settings (voice tone, emoji usage)
 * - FAQ templates generated
 */
export const setBusinessTypeAction = createSafeAction(
  setBusinessTypeSchema,
  async (input, ctx) => {
    // Verify ownership (user-scoped resource)
    if (verifyOwnership(ctx.user.id) !== true) {
      throw new Error("Unauthorized");
    }

    await ctx.db
      .update(profiles)
      .set({
        preferredBusinessType: input.businessType,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, ctx.user.id));

    return {
      success: true as const,
      businessType: input.businessType,
    };
  },
);

/**
 * Local development only: the origin the browser is on (for example
 * http://localhost:5050), so Google returns to the same origin that holds the
 * nonce cookie and the session. Null outside development.
 */
async function getDevRequestOrigin(): Promise<string | null> {
  if (process.env.NODE_ENV !== "development") return null;
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return null;
  return `${h.get("x-forwarded-proto") ?? "http"}://${host}`;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Google OAuth Initiation
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Initiate Google OAuth Flow
 *
 * Returns the Google OAuth URL for the client to redirect to.
 * Uses Safe Action pattern with auth verification.
 */
const initiateGoogleOAuthSchema = z.object({
  nextPath: z.string().optional(),
  /** Reconnect: one of the user's own accounts, so Google opens on it. */
  accountId: z.string().uuid().optional(),
});

export const signInWithGoogleAction = createSafeAction(
  initiateGoogleOAuthSchema,
  async (input, ctx) => {
    // Verify ownership (user-scoped resource)
    if (verifyOwnership(ctx.user.id) !== true) {
      throw new Error("Unauthorized");
    }

    const { sanitizeInternalPath } = await import("@/lib/auth/redirect-utils");
    const { createOAuthState } = await import("@/lib/google/oauth-state");
    const { getAuthUrl } = await import("@/lib/google/auth");

    const safeNextPath = sanitizeInternalPath(
      input.nextPath,
      "/onboarding?connected=1",
    );
    const { state, nonce } = createOAuthState(safeNextPath);

    const cookieStore = await cookies();
    cookieStore.set("gbp_oauth_nonce", nonce, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/auth/callback",
      maxAge: 10 * 60, // 10 minutes
    });

    // The hint is the email stored for the user's own account, never client text.
    const hinted =
      input.accountId === undefined
        ? undefined
        : (await loadGoogleAccountRows(ctx.user.id)).find(
            (account) => account.id === input.accountId,
          );

    const authUrl = getAuthUrl(
      state,
      getGoogleRedirectUri(await getDevRequestOrigin()),
      hinted?.email,
    );

    return { authUrl };
  },
);
