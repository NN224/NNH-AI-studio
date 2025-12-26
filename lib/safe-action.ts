// lib/safe-action.ts
import { z } from "zod";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { googleAccounts, locations } from "@/lib/db/schema";

/**
 * Enhanced Action State
 */
export type ActionState<T = void> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  requestId?: string;
  timestamp?: Date;
};

/**
 * Context object passed to action handlers
 */
export type ActionContext = {
  user: User;
  db: typeof db;
  supabase: ReturnType<typeof createClient>;
  requestId: string;
  helpers: {
    verifyAccountOwnership: (accountId: string) => Promise<boolean>;
    verifyLocationOwnership: (locationId: string) => Promise<boolean>;
    getUserGoogleAccount: () => Promise<{ id: string; email: string } | null>;
    triggerEvent: <T extends keyof import("@/lib/inngest/client").InngestEvents>(
      event: T,
      data: import("@/lib/inngest/client").InngestEvents[T]["data"]
    ) => Promise<void>;
  };
};

// --- Helpers ---

function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function createHelpers(user: User): ActionContext["helpers"] {
  const verifyAccountOwnership = async (accountId: string): Promise<boolean> => {
    const account = await db
      .select({ profileId: googleAccounts.profileId })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, accountId))
      .limit(1);
    return account.length > 0 && account[0].profileId === user.id;
  };

  return {
    verifyAccountOwnership,

    async verifyLocationOwnership(locationId: string): Promise<boolean> {
      const location = await db
        .select({ accountId: locations.accountId })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);
      if (location.length === 0) return false;
      return verifyAccountOwnership(location[0].accountId);
    },

    async getUserGoogleAccount() {
      const account = await db
        .select({ id: googleAccounts.id, email: googleAccounts.googleEmail })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id))
        .limit(1);
      return account[0] || null;
    },

    async triggerEvent<T extends keyof import("@/lib/inngest/client").InngestEvents>(
      event: T,
      data: import("@/lib/inngest/client").InngestEvents[T]["data"]
    ): Promise<void> {
      const { inngest } = await import("@/lib/inngest/client");
      // @ts-expect-error - Dynamic import typing handling
      await inngest.send({ name: event, data });
    }
  };
}

// --- Main Factory ---

/**
 * Create Authenticated Safe Action (The Standard)
 * 
 * New signature: createSafeAction(schema, handler) where handler receives (input, ctx)
 * Legacy signature: createSafeAction(actionName, schema, handler) where handler receives (input, user)
 * 
 * For backward compatibility, both signatures are supported.
 * New code should use the context-based signature.
 */
export function createSafeAction<TInput extends z.ZodTypeAny, TOutput>(
  schemaOrActionName: TInput | string,
  schemaOrHandler: TInput | ((input: z.infer<TInput>, ctx: ActionContext) => Promise<TOutput>),
  handler?: (input: z.infer<TInput>, user: User) => Promise<TOutput>
): (input: z.infer<TInput>) => Promise<ActionState<TOutput>> {
  // Legacy signature: createSafeAction(actionName, schema, handler)
  if (typeof schemaOrActionName === "string" && handler) {
    const actionName = schemaOrActionName;
    const schema = schemaOrHandler as TInput;
    const legacyHandler = handler as (input: z.infer<TInput>, user: User) => Promise<TOutput>;
    
    return async (input: z.infer<TInput>): Promise<ActionState<TOutput>> => {
      const requestId = generateRequestId();
      const timestamp = new Date();

      try {
        const supabase = createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
          return { success: false, error: "Unauthorized", requestId, timestamp };
        }

        const validation = schema.safeParse(input);
        if (!validation.success) {
          return {
            success: false,
            error: "Invalid input",
            fieldErrors: validation.error.flatten().fieldErrors as Record<string, string[]>,
            requestId,
            timestamp
          };
        }

        const data = await legacyHandler(validation.data, user);
        return { success: true, data, requestId, timestamp };
      } catch (error) {
        console.error(`[Action Error ${actionName} ${requestId}]:`, error);
        return handleServerError<TOutput>(error, requestId);
      }
    };
  }

  // New signature: createSafeAction(schema, handler)
  const schema = schemaOrActionName as TInput;
  const contextHandler = schemaOrHandler as (input: z.infer<TInput>, ctx: ActionContext) => Promise<TOutput>;
  
  return async (input: z.infer<TInput>): Promise<ActionState<TOutput>> => {
    const requestId = generateRequestId();
    const timestamp = new Date();

    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();

      if (authError || !user) {
        return { success: false, error: "Unauthorized", requestId, timestamp };
      }

      const validation = schema.safeParse(input);
      if (!validation.success) {
        return {
          success: false,
          error: "Invalid input",
          fieldErrors: validation.error.flatten().fieldErrors as Record<string, string[]>,
          requestId,
          timestamp
        };
      }

      const ctx: ActionContext = {
        user,
        db,
        supabase,
        requestId,
        helpers: createHelpers(user),
      };

      const data = await contextHandler(validation.data, ctx);

      return { success: true, data, requestId, timestamp };

    } catch (error) {
      console.error(`[Action Error ${requestId}]:`, error);
      return handleServerError<TOutput>(error, requestId);
    }
  };
}

/**
 * Create Public Action (No Auth Required)
 */
export function createPublicAction<TInput extends z.ZodTypeAny, TOutput>(
  schema: TInput,
  handler: (input: z.infer<TInput>) => Promise<TOutput>
) {
  return async (input: z.infer<TInput>): Promise<ActionState<TOutput>> => {
    const requestId = generateRequestId();
    try {
      const validation = schema.safeParse(input);
      if (!validation.success) {
        return {
          success: false,
          error: "Invalid input",
          fieldErrors: validation.error.flatten().fieldErrors as Record<string, string[]>
        };
      }
      const data = await handler(validation.data);
      return { success: true, data };
    } catch (error) {
      console.error(`[Public Action Error ${requestId}]:`, error);
      return handleServerError<TOutput>(error, requestId);
    }
  };
}

// --- Error Handler Utility ---
function handleServerError<TOutput>(error: unknown, requestId: string): ActionState<TOutput> {
  const timestamp = new Date();
  
  // Handle Database Errors (Postgres/Supabase)
  if (error && typeof error === "object" && "code" in error) {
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
      "PGRST116": "The requested resource was not found.",
      "PGRST301": "JWT expired. Please log in again.",
      "PGRST202": "Schema cache expired.",
      "PGRST204": "Relationship not found.",
    };

    const errorMessage =
      pgErrorMessages[dbError.code] ||
      supabaseErrorMessages[dbError.code] ||
      `Database error: ${dbError.message}`;

    return { success: false, error: errorMessage, requestId, timestamp };
  }

  if (error instanceof Error) {
    return { success: false, error: error.message, requestId, timestamp };
  }

  return { success: false, error: "Unexpected error", requestId, timestamp };
}

/**
 * Alias for backward compatibility with existing code that uses createEnhancedAction
 * This allows gradual migration without breaking existing code
 */
export const createEnhancedAction = createSafeAction;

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
export function createServiceRoleAction<
  TInput extends z.ZodTypeAny,
  TOutput
>(
  schema: TInput,
  handler: (
    input: z.infer<TInput>,
    ctx: ActionContext & {
      serviceSupabase: ReturnType<typeof createServiceRoleClient>
    }
  ) => Promise<TOutput>
) {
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
