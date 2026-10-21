// lib/safe-action.ts
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { logError, logInfo } from "@/lib/logger";
import { UserFacingError } from "@/lib/errors";
import { localizeActionError } from "@/lib/i18n/localize-action-error";

/**
 * Enhanced Action State
 * Includes optional metadata for FeatureNotAvailableError / QuotaExceededError
 */
export type ActionState<T = void> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  requestId?: string;
  timestamp?: Date;
  // FeatureNotAvailableError / QuotaExceededError metadata (optional)
  code?: string;
  requiredPlan?: string;
  currentPlan?: string;
  feature?: string;
  quota?: string;
  limit?: number;
  used?: number;
};

/**
 * Context object passed to action handlers
 */
export type ActionContext = {
  user: User;
  db: typeof db;
  supabase: Awaited<ReturnType<typeof createClient>>;
  requestId: string;
  helpers: {
    verifyAccountOwnership: (accountId: string) => Promise<boolean>;
    verifyLocationOwnership: (locationId: string) => Promise<boolean>;
    verifyReviewOwnership: (reviewId: string) => Promise<boolean>;
    getUserGoogleAccount: () => Promise<{
      id: string;
      email: string | null;
    } | null>;
    getFullGoogleAccount: () => Promise<{
      id: string;
      accessToken: string;
      refreshToken: string;
      tokenExpiresAt: Date | null;
    } | null>;
    triggerEvent: <
      T extends keyof import("@/lib/inngest/client").InngestEvents,
    >(
      event: T,
      data: import("@/lib/inngest/client").InngestEvents[T]["data"],
    ) => Promise<void>;
  };
};

// --- Helpers ---

function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

function createHelpers(user: User): ActionContext["helpers"] {
  const verifyAccountOwnership = async (
    accountId: string,
  ): Promise<boolean> => {
    const account = await db
      .select({ profileId: googleAccounts.profileId })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, accountId))
      .limit(1);
    return account.length > 0 && account[0].profileId === user.id;
  };

  const verifyLocationOwnership = async (
    locationId: string,
  ): Promise<boolean> => {
    const location = await db
      .select({ accountId: locations.accountId })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);
    if (location.length === 0) return false;
    if (!location[0].accountId) return false; // ✅ Fix: Check for null/undefined accountId
    return verifyAccountOwnership(location[0].accountId);
  };

  return {
    verifyAccountOwnership,
    verifyLocationOwnership,

    async verifyReviewOwnership(reviewId: string): Promise<boolean> {
      const review = await db
        .select({ locationId: reviews.locationId })
        .from(reviews)
        .where(eq(reviews.id, reviewId))
        .limit(1);
      if (review.length === 0) return false;
      // Reuse the existing location verification
      return verifyLocationOwnership(review[0].locationId);
    },

    async getUserGoogleAccount(): Promise<{
      id: string;
      email: string | null;
    } | null> {
      const account = await db
        .select({ id: googleAccounts.id, email: googleAccounts.googleEmail })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id))
        .limit(1);
      return account.length > 0 ? account[0] : null;
    },

    async getFullGoogleAccount(): Promise<{
      id: string;
      accessToken: string;
      refreshToken: string;
      tokenExpiresAt: Date | null;
    } | null> {
      const account = await db
        .select({
          id: googleAccounts.id,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id))
        .limit(1);
      return account.length > 0 ? account[0] : null;
    },

    async triggerEvent<
      T extends keyof import("@/lib/inngest/client").InngestEvents,
    >(
      event: T,
      data: import("@/lib/inngest/client").InngestEvents[T]["data"],
    ): Promise<void> {
      const { inngest } = await import("@/lib/inngest/client");
      type SendPayload = Parameters<typeof inngest.send>[0];
      const payload = { name: event, data } as Extract<
        SendPayload,
        { name: T }
      >;
      await inngest.send(payload);
    },
  };
}

// --- Main Factory ---

/**
 * Create Authenticated Safe Action
 *
 * Signature: createSafeAction(schema, handler) where handler receives (input, ctx)
 *
 * The context object provides:
 * - user: Authenticated user object
 * - db: Drizzle database client
 * - supabase: Supabase client
 * - requestId: Unique request identifier for logging
 * - helpers: Utility functions for common operations (ownership verification, etc.)
 */
export function createSafeAction<TInput extends z.ZodTypeAny, TOutput>(
  schema: TInput,
  handler: (input: z.infer<TInput>, ctx: ActionContext) => Promise<TOutput>,
): (input: z.infer<TInput>) => Promise<ActionState<TOutput>> {
  return async (input: z.infer<TInput>): Promise<ActionState<TOutput>> => {
    const requestId = generateRequestId();
    const timestamp = new Date();

    try {
      const supabase = await createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (
        (authError !== null && authError !== undefined) ||
        user === null ||
        user === undefined
      ) {
        return { success: false, error: "Unauthorized", requestId, timestamp };
      }

      const validation = schema.safeParse(input);
      if (!validation.success) {
        return {
          success: false,
          error: "Invalid input",
          fieldErrors: validation.error.flatten().fieldErrors as Record<
            string,
            string[]
          >,
          requestId,
          timestamp,
        };
      }

      const ctx: ActionContext = {
        user,
        db,
        supabase,
        requestId,
        helpers: createHelpers(user),
      };

      const data = await handler(validation.data, ctx);

      return { success: true, data, requestId, timestamp };
    } catch (error) {
      if (error instanceof UserFacingError) {
        logInfo(`[Action Error ${requestId}]: ${error.message}`);
      } else {
        logError(`[Action Error ${requestId}]:`, error);
      }
      return localizeErrorState(handleServerError<TOutput>(error, requestId));
    }
  };
}

/**
 * Context for Public Actions (no user required)
 */
export type PublicActionContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  requestId: string;
};

/**
 * Create Public Action (No Auth Required)
 *
 * Provides a context with supabase client for unauthenticated operations
 * like login, signup, password reset, etc.
 */
export function createPublicAction<TInput extends z.ZodTypeAny, TOutput>(
  schema: TInput,
  handler: (
    input: z.infer<TInput>,
    ctx: PublicActionContext,
  ) => Promise<TOutput>,
) {
  return async (input: z.infer<TInput>): Promise<ActionState<TOutput>> => {
    const requestId = generateRequestId();
    const timestamp = new Date();

    try {
      const validation = schema.safeParse(input);
      if (!validation.success) {
        return {
          success: false,
          error: "Invalid input",
          fieldErrors: validation.error.flatten().fieldErrors as Record<
            string,
            string[]
          >,
          requestId,
          timestamp,
        };
      }

      // Create Supabase client for public action context
      const supabase = await createClient();
      const ctx: PublicActionContext = { supabase, requestId };

      const data = await handler(validation.data, ctx);
      return { success: true, data, requestId, timestamp };
    } catch (error) {
      if (error instanceof UserFacingError) {
        logInfo(`[Public Action Error ${requestId}]: ${error.message}`);
      } else {
        logError(`[Public Action Error ${requestId}]:`, error);
      }
      return localizeErrorState(handleServerError<TOutput>(error, requestId));
    }
  };
}

/** Translates the user-facing error text into the request's language. */
async function localizeErrorState<TOutput>(
  state: ActionState<TOutput>,
): Promise<ActionState<TOutput>> {
  if (state.success || typeof state.error !== "string") return state;
  const error = await localizeActionError(state.error);
  return error === state.error ? state : { ...state, error };
}

// --- Billing error passthrough (FeatureNotAvailableError / QuotaExceededError) ---
function nonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function buildBillingErrorState<TOutput>(
  error: Error,
  requestId: string,
  timestamp: Date,
): ActionState<TOutput> {
  const meta = error as Error & Record<string, unknown>;
  const fields = {
    code: nonEmptyString(meta.code),
    requiredPlan: nonEmptyString(meta.requiredPlan),
    currentPlan: nonEmptyString(meta.currentPlan),
    feature: nonEmptyString(meta.feature),
    quota: nonEmptyString(meta.quota),
    limit: finiteNumber(meta.limit),
    used: finiteNumber(meta.used),
  };
  return {
    success: false,
    error: error.message,
    requestId,
    timestamp,
    ...(fields.code !== undefined && { code: fields.code }),
    ...(fields.requiredPlan !== undefined && {
      requiredPlan: fields.requiredPlan,
    }),
    ...(fields.currentPlan !== undefined && {
      currentPlan: fields.currentPlan,
    }),
    ...(fields.feature !== undefined && { feature: fields.feature }),
    ...(fields.quota !== undefined && { quota: fields.quota }),
    ...(fields.limit !== undefined && { limit: fields.limit }),
    ...(fields.used !== undefined && { used: fields.used }),
  };
}

// --- Error Handler Utility ---
function handleServerError<TOutput>(
  error: unknown,
  requestId: string,
): ActionState<TOutput> {
  const timestamp = new Date();

  // PRIORITY 1: Check billing errors FIRST (before database errors)
  // This prevents billing errors from being misidentified as database errors
  if (error instanceof Error) {
    if (
      (error.name === "FeatureNotAvailableError" ||
        error.name === "QuotaExceededError") &&
      "code" in error &&
      typeof (error as { code: unknown }).code === "string"
    ) {
      return buildBillingErrorState<TOutput>(error, requestId, timestamp);
    }

    if (error instanceof UserFacingError) {
      return { success: false, error: error.message, requestId, timestamp };
    }

    // Check for ZodError (validation errors that were thrown instead of handled)
    if (error instanceof z.ZodError) {
      // Convert ZodError issues to fieldErrors format
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of error.issues) {
        const path =
          (issue.path.join(".") ?? "") !== "" ? issue.path.join(".") : "value";
        if (fieldErrors[path] === null || fieldErrors[path] === undefined) {
          fieldErrors[path] = [];
        }
        fieldErrors[path].push(issue.message);
      }

      return {
        success: false,
        error: "Validation failed",
        fieldErrors,
        requestId,
        timestamp,
      };
    }

    // Generic Error - return message as-is
    return { success: false, error: error.message, requestId, timestamp };
  }

  // PRIORITY 2: Handle Database Errors (Postgres/Supabase)
  // Only check this AFTER billing errors to avoid false positives
  if (
    error !== null &&
    error !== undefined &&
    typeof error === "object" &&
    "code" in error
  ) {
    const dbError = error as { code: string; message: string };

    // PostgreSQL error codes
    const pgErrorMessages: Record<string, string> = {
      "23505": "This record already exists.",
      "23503": "Cannot delete - this record is referenced by other data.",
      "23502": "Required field is missing.",
      "23514": "Check constraint violation.",
      "42P01": "Database table not found.",
      "42501": "Insufficient privileges.",
      "42601": "Syntax error in query.",
      "42703": "Column does not exist.",
      "42883": "Function does not exist.",
    };

    // Supabase-specific error codes
    const supabaseErrorMessages: Record<string, string> = {
      PGRST116: "The requested resource was not found.",
      PGRST301: "JWT expired. Please log in again.",
      PGRST202: "Schema cache expired.",
      PGRST204: "Relationship not found.",
    };

    const errorMessage =
      pgErrorMessages[dbError.code] ||
      supabaseErrorMessages[dbError.code] ||
      `Database error: ${dbError.message}`;

    return { success: false, error: errorMessage, requestId, timestamp };
  }

  return { success: false, error: "Unexpected error", requestId, timestamp };
}
