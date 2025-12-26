// lib/safe-action-enhanced.ts
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";
import { db } from "@/lib/db";
import { eq, and } from "drizzle-orm";
import { googleAccounts, locations } from "@/lib/db/schema";

/**
 * Enhanced Action State with Request Tracking
 */
export type EnhancedActionState<T = void> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  requestId?: string; // For error tracking
  timestamp?: Date;
};

/**
 * Context object passed to action handlers
 * Includes user, database, and helper methods
 */
export type ActionContext = {
  user: User;
  db: typeof db;
  supabase: ReturnType<typeof createClient>;
  requestId: string;

  // Helper methods for common patterns
  helpers: {
    /**
     * Verify user owns a Google Account
     */
    verifyAccountOwnership: (accountId: string) => Promise<boolean>;

    /**
     * Verify user owns a Location (through account ownership)
     */
    verifyLocationOwnership: (locationId: string) => Promise<boolean>;

    /**
     * Get user's primary Google Account
     */
    getUserGoogleAccount: () => Promise<{ id: string; email: string } | null>;

    /**
     * Trigger Inngest event (type-safe)
     */
    triggerEvent: <T extends keyof import("@/lib/inngest/client").InngestEvents>(
      event: T,
      data: import("@/lib/inngest/client").InngestEvents[T]["data"]
    ) => Promise<void>;
  };
};

/**
 * Enhanced Action Handler with Context
 */
type EnhancedActionHandler<TInput, TOutput> = (
  input: TInput,
  ctx: ActionContext
) => Promise<TOutput>;

/**
 * Generate unique request ID for tracking
 */
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Create helper methods for the action context
 */
function createHelpers(user: User, supabase: ReturnType<typeof createClient>) {
  return {
    async verifyAccountOwnership(accountId: string): Promise<boolean> {
      const account = await db
        .select({ profileId: googleAccounts.profileId })
        .from(googleAccounts)
        .where(eq(googleAccounts.id, accountId))
        .limit(1);

      return account.length > 0 && account[0].profileId === user.id;
    },

    async verifyLocationOwnership(locationId: string): Promise<boolean> {
      const location = await db
        .select({ accountId: locations.accountId })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (location.length === 0) return false;

      return this.verifyAccountOwnership(location[0].accountId);
    },

    async getUserGoogleAccount() {
      const account = await db
        .select({
          id: googleAccounts.id,
          email: googleAccounts.email
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id))
        .limit(1);

      return account[0] || null;
    },

    async triggerEvent(event: string, data: any) {
      const { inngest } = await import("@/lib/inngest/client");
      await inngest.send({ name: event as any, data });
    }
  };
}

/**
 * Enhanced Safe Action Factory with RLS Helpers
 *
 * Provides additional context and helper methods for common patterns
 * in the NNH AI Studio platform.
 *
 * @example
 * ```typescript
 * export const updateLocation = createEnhancedAction(
 *   updateLocationSchema,
 *   async (input, ctx) => {
 *     // Automatic ownership verification
 *     if (!await ctx.helpers.verifyLocationOwnership(input.locationId)) {
 *       throw new Error("You don't have permission to update this location");
 *     }
 *
 *     // Business logic with context
 *     const result = await ctx.db.update(locations)
 *       .set({ locationName: input.name })
 *       .where(eq(locations.id, input.locationId))
 *       .returning();
 *
 *     // Trigger sync if needed
 *     await ctx.helpers.triggerEvent("app/sync.location_reviews", {
 *       locationId: input.locationId,
 *       accountId: result[0].accountId
 *     });
 *
 *     return result[0];
 *   }
 * );
 * ```
 */
export function createEnhancedAction<
  TInput extends z.ZodTypeAny,
  TOutput
>(
  schema: TInput,
  handler: EnhancedActionHandler<z.infer<TInput>, TOutput>
) {
  return async (
    input: z.infer<TInput>
  ): Promise<EnhancedActionState<TOutput>> => {
    const requestId = generateRequestId();
    const timestamp = new Date();

    try {
      // Step 1: Authentication
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        return {
          success: false,
          error: "Unauthorized. Please log in to continue.",
          requestId,
          timestamp,
        };
      }

      // Step 2: Validation
      const validationResult = schema.safeParse(input);

      if (!validationResult.success) {
        const fieldErrors = validationResult.error.flatten()
          .fieldErrors as Record<string, string[]>;

        return {
          success: false,
          error: "Invalid input data. Please check the form fields.",
          fieldErrors,
          requestId,
          timestamp,
        };
      }

      // Step 3: Create context with helpers
      const ctx: ActionContext = {
        user,
        db,
        supabase,
        requestId,
        helpers: createHelpers(user, supabase),
      };

      // Step 4: Execute handler with context
      const data = await handler(validationResult.data, ctx);

      return {
        success: true,
        data,
        requestId,
        timestamp,
      };
    } catch (error) {
      console.error(`[Action Error ${requestId}]:`, error);

      // Enhanced error handling for Supabase errors
      if (error && typeof error === "object" && "code" in error) {
        const dbError = error as { code: string; message: string; details?: string };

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
          "PGRST116": "The requested resource was not found.",
          "PGRST301": "JWT expired. Please log in again.",
          "PGRST202": "Schema cache expired.",
          "PGRST204": "Relationship not found.",
        };

        const errorMessage =
          pgErrorMessages[dbError.code] ||
          supabaseErrorMessages[dbError.code] ||
          `Database error: ${dbError.message}`;

        return {
          success: false,
          error: errorMessage,
          requestId,
          timestamp,
        };
      }

      // Handle known application errors
      if (error instanceof Error) {
        // Check for specific error patterns
        if (error.message.includes("permission")) {
          return {
            success: false,
            error: error.message,
            requestId,
            timestamp,
          };
        }

        if (error.message.includes("not found")) {
          return {
            success: false,
            error: error.message,
            requestId,
            timestamp,
          };
        }

        // Default error message
        return {
          success: false,
          error: error.message,
          requestId,
          timestamp,
        };
      }

      return {
        success: false,
        error: "An unexpected error occurred. Please try again.",
        requestId,
        timestamp,
      };
    }
  };
}

/**
 * Create Action with Custom RLS Policy
 *
 * For actions that need to bypass standard RLS or use service role
 *
 * @example
 * ```typescript
 * export const adminAction = createServiceRoleAction(
 *   adminSchema,
 *   async (input, ctx) => {
 *     // This has access to service role client
 *     const { data } = await ctx.serviceSupabase
 *       .from("restricted_table")
 *       .select("*");
 *
 *     return data;
 *   }
 * );
 * ```
 */
export function createServiceRoleAction<
  TInput extends z.ZodTypeAny,
  TOutput
>(
  schema: TInput,
  handler: (
    input: z.infer<TInput>,
    ctx: ActionContext & {
      serviceSupabase: ReturnType<typeof createClient>
    }
  ) => Promise<TOutput>
) {
  // Implementation would be similar but create a service role client
  // This is a placeholder - actual implementation depends on your service role setup
  throw new Error("Service role actions not yet implemented - requires service role key setup");
}

/**
 * Create Batch Action with Transaction Support
 *
 * For actions that need to perform multiple operations atomically
 *
 * @example
 * ```typescript
 * export const batchUpdateLocations = createBatchAction(
 *   batchSchema,
 *   async (input, ctx) => {
 *     return await ctx.db.transaction(async (tx) => {
 *       const results = [];
 *       for (const item of input.items) {
 *         const result = await tx.update(locations)
 *           .set(item.updates)
 *           .where(eq(locations.id, item.id))
 *           .returning();
 *         results.push(result[0]);
 *       }
 *       return results;
 *     });
 *   }
 * );
 * ```
 */
export function createBatchAction<
  TInput extends z.ZodTypeAny,
  TOutput
>(
  schema: TInput,
  handler: EnhancedActionHandler<z.infer<TInput>, TOutput>
) {
  // Reuse enhanced action with additional batch-specific handling
  return createEnhancedAction(schema, handler);
}