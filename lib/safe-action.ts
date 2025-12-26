// lib/safe-action.ts
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

/**
 * Standardized Action State
 *
 * All Server Actions return this consistent structure for predictable client-side handling.
 */
export type ActionState<T = void> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>; // For form field validation errors
};

/**
 * Action Handler Function Type
 *
 * Receives:
 * - `input`: Validated input data (after Zod parsing)
 * - `user`: Authenticated Supabase user object
 *
 * Returns: The data payload (will be wrapped in ActionState)
 */
type ActionHandler<TInput, TOutput> = (
  input: TInput,
  user: User
) => Promise<TOutput>;

/**
 * Enhanced Server-Side Error Logger
 *
 * Logs detailed error information to the server console for debugging.
 * This is CRITICAL for solo developers who need immediate visibility into failures.
 */
function logServerError(
  actionName: string,
  error: unknown,
  context: {
    input?: unknown;
    userId?: string;
    timestamp?: string;
  }
) {
  const timestamp = context.timestamp || new Date().toISOString();

  console.error("\n" + "━".repeat(80));
  console.error(`❌ [SAFE ACTION ERROR] ${actionName}`);
  console.error("━".repeat(80));
  console.error(`⏰ Timestamp: ${timestamp}`);

  if (context.userId) {
    console.error(`👤 User ID: ${context.userId}`);
  }

  if (context.input) {
    console.error(`📥 Input Data:`, JSON.stringify(context.input, null, 2));
  }

  console.error(`\n🔥 Error Details:`);

  if (error instanceof Error) {
    console.error(`   Name: ${error.name}`);
    console.error(`   Message: ${error.message}`);
    if (error.stack) {
      console.error(`\n📚 Stack Trace:`);
      console.error(error.stack);
    }
  } else if (error && typeof error === "object") {
    console.error(JSON.stringify(error, null, 2));
  } else {
    console.error(error);
  }

  console.error("━".repeat(80) + "\n");
}

/**
 * Safe Action Factory (Factory Pattern) - Solo Developer Edition
 *
 * Creates production-grade Server Actions with:
 * - ✅ Automatic authentication guard
 * - ✅ Type-safe input validation (Zod)
 * - ✅ ENHANCED server-side error logging (detailed visibility)
 * - ✅ Standardized error handling
 * - ✅ Consistent return type (ActionState<T>)
 * - ✅ Full TypeScript inference
 *
 * @example
 * ```typescript
 * // Define schema
 * const updateNameSchema = z.object({
 *   name: z.string().min(1, "Name is required"),
 * });
 *
 * // Create action
 * export const updateName = createSafeAction(
 *   "updateName", // Action name for logging
 *   updateNameSchema,
 *   async (input, user) => {
 *     await db.update(profiles)
 *       .set({ name: input.name })
 *       .where(eq(profiles.userId, user.id));
 *
 *     return { name: input.name, updatedAt: new Date() };
 *   }
 * );
 *
 * // Client-side usage with hook
 * const { execute, isPending } = useServerAction(updateName);
 * await execute({ name: "John Doe" });
 * ```
 *
 * @param actionName - Descriptive name for logging/debugging
 * @param schema - Zod schema for input validation
 * @param handler - Async function containing business logic
 * @returns Type-safe Server Action function
 */
export function createSafeAction<
  TInput extends z.ZodTypeAny,
  TOutput
>(
  actionName: string,
  schema: TInput,
  handler: ActionHandler<z.infer<TInput>, TOutput>
) {
  return async (
    input: z.infer<TInput>
  ): Promise<ActionState<TOutput>> => {
    const timestamp = new Date().toISOString();
    let userId: string | undefined;

    try {
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      // Step 1: Authentication Guard
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        // Log auth failure (but don't expose sensitive details to client)
        console.warn(
          `⚠️  [${actionName}] Authentication failed at ${timestamp}`,
          authError ? `Error: ${authError.message}` : "No user session"
        );

        return {
          success: false,
          error: "Unauthorized. Please log in to continue.",
        };
      }

      userId = user.id;

      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      // Step 2: Input Validation (Zod)
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      const validationResult = schema.safeParse(input);

      if (!validationResult.success) {
        const fieldErrors = validationResult.error.flatten()
          .fieldErrors as Record<string, string[]>;

        // Log validation failure with input data
        logServerError(actionName, validationResult.error, {
          input,
          userId,
          timestamp,
        });

        return {
          success: false,
          error: "Invalid input data. Please check the form fields.",
          fieldErrors,
        };
      }

      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      // Step 3: Execute Handler (Business Logic)
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      const data = await handler(validationResult.data, user);

      // Success log (optional - can be disabled in production)
      if (process.env.NODE_ENV === "development") {
        console.log(`✅ [${actionName}] Success for user ${userId}`);
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      // Step 4: Global Error Handling with ENHANCED LOGGING
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

      // 🔥 CRITICAL: Log full error details to server console
      logServerError(actionName, error, { input, userId, timestamp });

      // Handle Zod validation errors (defensive - shouldn't reach here)
      if (error instanceof z.ZodError) {
        return {
          success: false,
          error: "Validation error occurred.",
          fieldErrors: error.flatten().fieldErrors as Record<
            string,
            string[]
          >,
        };
      }

      // Handle Supabase/Database errors
      if (error && typeof error === "object" && "code" in error) {
        const dbError = error as { code: string; message: string };

        // Map common database error codes to user-friendly messages
        const errorMessages: Record<string, string> = {
          "23505": "This record already exists.",
          "23503": "Cannot delete - this record is referenced by other data.",
          "23502": "Required field is missing.",
          "42P01": "Database table not found.",
          "PGRST116": "Row not found or insufficient permissions.",
        };

        return {
          success: false,
          error: errorMessages[dbError.code] || `Database error: ${dbError.message}`,
        };
      }

      // Handle generic errors
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred. Please try again.",
      };
    }
  };
}

/**
 * Helper: Create Safe Action without Authentication
 *
 * Use this for public actions that don't require authentication (e.g., newsletter signup).
 *
 * @example
 * ```typescript
 * export const subscribeNewsletter = createPublicAction(
 *   "subscribeNewsletter",
 *   z.object({ email: z.string().email() }),
 *   async (input) => {
 *     await db.insert(subscribers).values({ email: input.email });
 *     return { subscribed: true };
 *   }
 * );
 * ```
 */
export function createPublicAction<
  TInput extends z.ZodTypeAny,
  TOutput
>(
  actionName: string,
  schema: TInput,
  handler: (input: z.infer<TInput>) => Promise<TOutput>
) {
  return async (
    input: z.infer<TInput>
  ): Promise<ActionState<TOutput>> => {
    const timestamp = new Date().toISOString();

    try {
      // Input Validation
      const validationResult = schema.safeParse(input);

      if (!validationResult.success) {
        logServerError(actionName, validationResult.error, {
          input,
          timestamp,
        });

        return {
          success: false,
          error: "Invalid input data.",
          fieldErrors: validationResult.error.flatten().fieldErrors as Record<
            string,
            string[]
          >,
        };
      }

      // Execute Handler
      const data = await handler(validationResult.data);

      if (process.env.NODE_ENV === "development") {
        console.log(`✅ [${actionName}] Public action succeeded`);
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      logServerError(actionName, error, { input, timestamp });

      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
      };
    }
  };
}
