// lib/safe-action.ts
import { z } from "zod";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { logError } from "@/lib/logger";

/**
 * Enhanced Action State
 * Includes optional metadata for FeatureNotAvailableError
 */
export type ActionState<T = void> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  requestId?: string;
  timestamp?: Date;
  // FeatureNotAvailableError metadata (optional)
  code?: string;
  requiredPlan?: string;
  currentPlan?: string;
  feature?: string;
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
      // @ts-expect-error - Dynamic import typing handling
      await inngest.send({ name: event, data });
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
      logError(`[Action Error ${requestId}]:`, error);
      return handleServerError<TOutput>(error, requestId);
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
      logError(`[Public Action Error ${requestId}]:`, error);
      return handleServerError<TOutput>(error, requestId);
    }
  };
}

// --- Error Handler Utility ---
function handleServerError<TOutput>(
  error: unknown,
  requestId: string,
): ActionState<TOutput> {
  const timestamp = new Date();

  // PRIORITY 1: Check for FeatureNotAvailableError FIRST (before database errors)
  // This prevents billing errors from being misidentified as database errors
  if (error instanceof Error) {
    // Preserve FeatureNotAvailableError metadata for better client-side handling
    if (
      error.name === "FeatureNotAvailableError" &&
      "code" in error &&
      typeof (error as { code: unknown }).code === "string"
    ) {
      const featureError = error as {
        code: string;
        requiredPlan?: string;
        currentPlan?: string;
        feature?: string;
      };
      const result: ActionState<TOutput> = {
        success: false,
        error: error.message,
        requestId,
        timestamp,
      };

      // Add metadata if present
      if (
        featureError.code !== null &&
        featureError.code !== undefined &&
        featureError.code !== ""
      ) {
        result.code = featureError.code;
      }
      if (
        featureError.requiredPlan !== null &&
        featureError.requiredPlan !== undefined &&
        featureError.requiredPlan !== ""
      ) {
        result.requiredPlan = featureError.requiredPlan;
      }
      if (
        featureError.currentPlan !== null &&
        featureError.currentPlan !== undefined &&
        featureError.currentPlan !== ""
      ) {
        result.currentPlan = featureError.currentPlan;
      }
      if (
        featureError.feature !== null &&
        featureError.feature !== undefined &&
        featureError.feature !== ""
      ) {
        result.feature = featureError.feature;
      }

      return result;
    }

    // Check for BillingLimitError
    if (
      error.name === "BillingLimitError" &&
      "code" in error &&
      typeof (error as { code: unknown }).code === "string"
    ) {
      const billingError = error as {
        code: string;
        requiredPlan?: string;
        currentPlan?: string;
        limit?: number;
        current?: number;
      };
      const result: ActionState<TOutput> = {
        success: false,
        error: error.message,
        requestId,
        timestamp,
      };

      // Add metadata if present
      if (
        billingError.code !== null &&
        billingError.code !== undefined &&
        billingError.code !== ""
      ) {
        result.code = billingError.code;
      }
      if (
        billingError.requiredPlan !== null &&
        billingError.requiredPlan !== undefined &&
        billingError.requiredPlan !== ""
      ) {
        result.requiredPlan = billingError.requiredPlan;
      }
      if (
        billingError.currentPlan !== null &&
        billingError.currentPlan !== undefined &&
        billingError.currentPlan !== ""
      ) {
        result.currentPlan = billingError.currentPlan;
      }

      return result;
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

/**
 * Create Action with Custom RLS Policy (Service Role)
 *
 * This function creates an action that uses the Service Role client to bypass Row Level Security (RLS).
 * Use this only for admin operations or when you need to bypass RLS policies.
 *
 * **Important:** Requires `SUPABASE_SERVICE_ROLE_KEY` in your `.env.local` file.
 * You can find this key in your Supabase project settings under API > Service Role Key.
 *
 * @example
 * ```typescript
 * export const adminAction = createServiceRoleAction(
 *   adminSchema,
 *   async (input, ctx) => {
 *     // This has access to service role client (bypasses RLS)
 *     const { data } = await ctx.serviceSupabase
 *       .from("restricted_table")
 *       .select("*");
 *
 *     return data;
 *   }
 * );
 * ```
 *
 * @throws {Error} If SUPABASE_SERVICE_ROLE_KEY is not defined in environment variables
 */
export function createServiceRoleAction<TInput extends z.ZodTypeAny, TOutput>(
  schema: TInput,
  handler: (
    input: z.infer<TInput>,
    ctx: ActionContext & {
      serviceSupabase: ReturnType<typeof createServiceRoleClient>;
    },
  ) => Promise<TOutput>,
): (input: z.infer<TInput>) => Promise<ActionState<TOutput>> {
  // Reuse the base Safe Action logic (user auth + Zod validation)
  return createSafeAction(schema, async (data, ctx) => {
    // 1. Create Supabase client with Service Role permissions (bypasses RLS)
    const serviceSupabase = createServiceRoleClient();

    // 2. Merge the service role client into the context
    const enhancedCtx = {
      ...ctx,
      serviceSupabase,
    };

    // 3. Execute the handler with enhanced context (includes serviceSupabase)
    return handler(data, enhancedCtx);
  });
}
