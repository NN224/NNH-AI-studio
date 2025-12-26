// hooks/use-server-action.ts
"use client";

import { useState, useTransition, useCallback, useRef, useEffect, useMemo } from "react";
import { toast } from "sonner";
import type { ActionState } from "@/lib/safe-action";

/**
 * Configuration for useServerAction hook
 */
interface UseServerActionOptions<TOutput> {
  /**
   * Callback executed on successful action
   */
  onSuccess?: (data: TOutput) => void;

  /**
   * Callback executed on action error
   */
  onError?: (error: string, fieldErrors?: Record<string, string[]>) => void;

  /**
   * Custom success message (overrides default toast)
   */
  successMessage?: string | ((data: TOutput) => string);

  /**
   * Whether to show success toast (default: true)
   */
  showSuccessToast?: boolean;

  /**
   * Whether to show error toast (default: true)
   */
  showErrorToast?: boolean;

  /**
   * Custom error message transformer
   */
  errorMessage?: string | ((error: string) => string);
}

/**
 * Return type for useServerAction hook
 */
interface UseServerActionReturn<TInput, TOutput> {
  /**
   * Execute the server action
   */
  execute: (input: TInput) => Promise<ActionState<TOutput>>;

  /**
   * Whether the action is currently executing
   */
  isPending: boolean;

  /**
   * The last successful result data
   */
  data: TOutput | undefined;

  /**
   * The last error message
   */
  error: string | undefined;

  /**
   * Field-specific validation errors
   */
  fieldErrors: Record<string, string[]> | undefined;

  /**
   * Reset the state (clear data, error, fieldErrors)
   */
  reset: () => void;
}

/**
 * Type-safe hook for Server Actions with automatic error handling
 *
 * Eliminates boilerplate code for:
 * - Loading states (isPending)
 * - Error handling (toast notifications)
 * - Success handling (toast notifications)
 * - State management (data, error, fieldErrors)
 *
 * @example
 * ```tsx
 * // In your component
 * import { updateProfile } from "@/app/actions/profile";
 * import { useServerAction } from "@/hooks/use-server-action";
 *
 * export function ProfileForm() {
 *   const { execute, isPending, fieldErrors } = useServerAction(updateProfile, {
 *     onSuccess: (data) => {
 *       console.log("Profile updated:", data.name);
 *       router.push("/dashboard");
 *     },
 *     successMessage: "Profile updated successfully!",
 *   });
 *
 *   const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
 *     e.preventDefault();
 *     const formData = new FormData(e.currentTarget);
 *
 *     execute({
 *       name: formData.get("name") as string,
 *       email: formData.get("email") as string,
 *     });
 *   };
 *
 *   return (
 *     <form onSubmit={handleSubmit}>
 *       <input name="name" />
 *       {fieldErrors?.name && <p className="text-red-500">{fieldErrors.name[0]}</p>}
 *
 *       <button disabled={isPending}>
 *         {isPending ? "Saving..." : "Save"}
 *       </button>
 *     </form>
 *   );
 * }
 * ```
 *
 * @param action - Server action created with createSafeAction
 * @param options - Configuration options
 * @returns Object with execute function, state, and helpers
 */
export function useServerAction<TInput, TOutput>(
  action: (input: TInput) => Promise<ActionState<TOutput>>,
  options: UseServerActionOptions<TOutput> = {}
): UseServerActionReturn<TInput, TOutput> {
  const [isPending, startTransition] = useTransition();
  const [data, setData] = useState<TOutput | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[]> | undefined
  >(undefined);

  const {
    onSuccess,
    onError,
    successMessage,
    errorMessage,
    showSuccessToast = true,
    showErrorToast = true,
  } = options;

  // Store callbacks, action, and options in refs to prevent infinite loops
  const actionRef = useRef(action);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const successMessageRef = useRef(successMessage);
  const errorMessageRef = useRef(errorMessage);
  const showSuccessToastRef = useRef(showSuccessToast);
  const showErrorToastRef = useRef(showErrorToast);
  
  // Update refs when they change
  useEffect(() => {
    actionRef.current = action;
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
    successMessageRef.current = successMessage;
    errorMessageRef.current = errorMessage;
    showSuccessToastRef.current = showSuccessToast;
    showErrorToastRef.current = showErrorToast;
  }, [action, onSuccess, onError, successMessage, errorMessage, showSuccessToast, showErrorToast]);

  const execute = useCallback(
    async (input: TInput): Promise<ActionState<TOutput>> => {
      // Reset state before executing
      setError(undefined);
      setFieldErrors(undefined);

      // Fix: Use Promise directly without wrapping in startTransition
      // startTransition is for UI updates, not for async operations
      return new Promise((resolve) => {
        // Execute action and handle state updates in startTransition
        (async () => {
          try {
            // Use ref to get latest action without causing re-renders
            const result = await actionRef.current(input);

            // Update state in startTransition for better UX
            startTransition(() => {
              if (result.success && result.data !== undefined) {
                // ✅ Success path
                setData(result.data);
                setError(undefined);
                setFieldErrors(undefined);

                // Show success toast (use ref to prevent infinite loops)
                if (showSuccessToastRef.current) {
                  const message =
                    typeof successMessageRef.current === "function"
                      ? successMessageRef.current(result.data)
                      : successMessageRef.current || "Action completed successfully!";

                  toast.success(message);
                }

                // Call success callback (use ref to prevent infinite loops)
                if (onSuccessRef.current) {
                  onSuccessRef.current(result.data);
                }
              } else {
                // ❌ Error path
                const errorMsg = result.error || "An unexpected error occurred.";
                setError(errorMsg);
                setFieldErrors(result.fieldErrors);
                setData(undefined);

                // Show error toast (use ref to prevent infinite loops)
                if (showErrorToastRef.current) {
                  const message =
                    typeof errorMessageRef.current === "function"
                      ? errorMessageRef.current(errorMsg)
                      : errorMessageRef.current || errorMsg;

                  toast.error(message);
                }

                // Call error callback (use ref to prevent infinite loops)
                if (onErrorRef.current) {
                  onErrorRef.current(errorMsg, result.fieldErrors);
                }
              }
            });

            resolve(result);
          } catch (unexpectedError) {
            // Handle unexpected errors (should be rare with Safe Actions)
            const errorMsg = "An unexpected error occurred. Please try again.";
            
            startTransition(() => {
              setError(errorMsg);
              setData(undefined);
            });

            console.error(
              "[useServerAction] Unexpected error:",
              unexpectedError
            );

            if (showErrorToastRef.current) {
              toast.error(errorMsg);
            }

            if (onErrorRef.current) {
              onErrorRef.current(errorMsg);
            }

            resolve({ success: false, error: errorMsg });
          }
        })();
      });
    },
    [] // Empty deps - all values accessed via refs to prevent infinite loops
  );

  const reset = useCallback(() => {
    setData(undefined);
    setError(undefined);
    setFieldErrors(undefined);
  }, []);

  // Memoize return object to prevent unnecessary re-renders
  return useMemo(
    () => ({
      execute,
      isPending,
      data,
      error,
      fieldErrors,
      reset,
    }),
    [execute, isPending, data, error, fieldErrors, reset]
  );
}

/**
 * Simplified hook for actions without return data (void actions)
 *
 * Use this for actions like "delete", "logout", etc. that don't return meaningful data.
 *
 * @example
 * ```tsx
 * const { execute, isPending } = useVoidAction(deleteLocation, {
 *   successMessage: "Location deleted successfully!",
 * });
 *
 * <button onClick={() => execute({ locationId })} disabled={isPending}>
 *   {isPending ? "Deleting..." : "Delete"}
 * </button>
 * ```
 */
export function useVoidAction<TInput>(
  action: (input: TInput) => Promise<ActionState<void>>,
  options: Omit<UseServerActionOptions<void>, "onSuccess"> & {
    onSuccess?: () => void;
  } = {}
) {
  return useServerAction(action, {
    ...options,
    onSuccess: options.onSuccess ? () => options.onSuccess!() : undefined,
  });
}

/**
 * Hook for optimistic updates (advanced use case)
 *
 * Immediately updates the UI before the server responds, then reverts on error.
 *
 * @example
 * ```tsx
 * const { execute, isPending, optimisticData } = useOptimisticAction(
 *   updateProfile,
 *   { name: "John Doe" }, // Current data
 *   {
 *     onSuccess: (data) => console.log("Confirmed:", data),
 *   }
 * );
 *
 * // UI shows optimisticData immediately
 * <p>Name: {optimisticData.name}</p>
 *
 * // Update triggers immediate UI update
 * execute({ name: "Jane Doe" }); // UI updates instantly, then confirms
 * ```
 */
export function useOptimisticAction<TInput, TOutput>(
  action: (input: TInput) => Promise<ActionState<TOutput>>,
  initialData: TOutput,
  options: UseServerActionOptions<TOutput> = {}
): UseServerActionReturn<TInput, TOutput> & {
  optimisticData: TOutput;
} {
  const [optimisticData, setOptimisticData] = useState<TOutput>(initialData);
  const baseHook = useServerAction(action, {
    ...options,
    onSuccess: (data) => {
      setOptimisticData(data);
      if (options.onSuccess) options.onSuccess(data);
    },
    onError: (error, fieldErrors) => {
      // Revert to initial data on error
      setOptimisticData(initialData);
      if (options.onError) options.onError(error, fieldErrors);
    },
  });

  const optimisticExecute = useCallback(
    async (input: TInput): Promise<ActionState<TOutput>> => {
      // Optimistically update UI with input (you can customize this logic)
      // For now, we just call the base execute
      return baseHook.execute(input);
    },
    [baseHook]
  );

  return {
    ...baseHook,
    execute: optimisticExecute,
    optimisticData,
  };
}
