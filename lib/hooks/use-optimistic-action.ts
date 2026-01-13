"use client";

// lib/hooks/use-optimistic-action.ts
// Hook for optimistic updates with server actions
// Provides instant UI feedback while the server processes the request

import { useState, useCallback, useTransition } from "react";
import { toast } from "sonner";

/**
 * Result type from server actions
 */
interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Options for useOptimisticAction hook
 */
interface UseOptimisticActionOptions<TData, TInput> {
  /**
   * The server action to call
   */
  action: (input: TInput) => Promise<ActionResult<TData>>;

  /**
   * Initial data state
   */
  initialData?: TData;

  /**
   * Function to compute optimistic data before server response
   */
  optimisticUpdate?: (currentData: TData | undefined, input: TInput) => TData;

  /**
   * Callback on successful action
   */
  onSuccess?: (data: TData) => void;

  /**
   * Callback on failed action
   */
  onError?: (error: string) => void;

  /**
   * Show toast notifications
   */
  showToast?: boolean;

  /**
   * Success toast message
   */
  successMessage?: string;

  /**
   * Error toast message (overrides server error)
   */
  errorMessage?: string;
}

/**
 * Hook for optimistic updates with server actions
 *
 * @example
 * ```tsx
 * const { execute, data, isPending, isOptimistic } = useOptimisticAction({
 *   action: updateLocation,
 *   initialData: location,
 *   optimisticUpdate: (current, input) => ({
 *     ...current,
 *     ...input.data,
 *   }),
 *   onSuccess: () => router.refresh(),
 *   successMessage: "Location updated!",
 * });
 *
 * // In your component:
 * <Button onClick={() => execute({ locationId, data: newData })} disabled={isPending}>
 *   {isPending ? "Saving..." : "Save"}
 * </Button>
 * ```
 */
export function useOptimisticAction<TData, TInput>(
  options: UseOptimisticActionOptions<TData, TInput>,
) {
  const {
    action,
    initialData,
    optimisticUpdate,
    onSuccess,
    onError,
    showToast = true,
    successMessage,
    errorMessage,
  } = options;

  const [data, setData] = useState<TData | undefined>(initialData);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isOptimistic, setIsOptimistic] = useState(false);

  const execute = useCallback(
    async (input: TInput) => {
      setError(null);

      // Apply optimistic update immediately
      if (optimisticUpdate && data !== undefined) {
        const optimisticData = optimisticUpdate(data, input);
        setData(optimisticData);
        setIsOptimistic(true);
      }

      startTransition(async () => {
        try {
          const result = await action(input);

          if (result.success && result.data) {
            // Update with actual server data
            setData(result.data);
            setIsOptimistic(false);

            if (showToast && successMessage) {
              toast.success(successMessage);
            }

            onSuccess?.(result.data);
          } else {
            // Revert optimistic update on error
            setData(initialData);
            setIsOptimistic(false);

            const errorMsg = result.error || "An error occurred";
            setError(errorMsg);

            if (showToast) {
              toast.error(errorMessage || errorMsg);
            }

            onError?.(errorMsg);
          }
        } catch (err) {
          // Revert optimistic update on exception
          setData(initialData);
          setIsOptimistic(false);

          const errorMsg =
            err instanceof Error ? err.message : "An unexpected error occurred";
          setError(errorMsg);

          if (showToast) {
            toast.error(errorMessage || errorMsg);
          }

          onError?.(errorMsg);
        }
      });
    },
    [
      action,
      data,
      initialData,
      optimisticUpdate,
      onSuccess,
      onError,
      showToast,
      successMessage,
      errorMessage,
    ],
  );

  const reset = useCallback(() => {
    setData(initialData);
    setError(null);
    setIsOptimistic(false);
  }, [initialData]);

  return {
    /**
     * Execute the action with optimistic update
     */
    execute,

    /**
     * Current data (may be optimistic)
     */
    data,

    /**
     * Set data manually
     */
    setData,

    /**
     * Current error message
     */
    error,

    /**
     * Whether the action is pending
     */
    isPending,

    /**
     * Whether the current data is optimistic (not confirmed by server)
     */
    isOptimistic,

    /**
     * Reset to initial state
     */
    reset,
  };
}

/**
 * Simple hook for mutations without optimistic updates
 * Just handles loading state and error handling
 */
export function useMutation<TData, TInput>(
  action: (input: TInput) => Promise<ActionResult<TData>>,
  options?: {
    onSuccess?: (data: TData) => void;
    onError?: (error: string) => void;
    successMessage?: string;
    errorMessage?: string;
  },
) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const execute = useCallback(
    async (input: TInput) => {
      setError(null);

      startTransition(async () => {
        try {
          const result = await action(input);

          if (result.success && result.data) {
            if (options?.successMessage) {
              toast.success(options.successMessage);
            }
            options?.onSuccess?.(result.data);
          } else {
            const errorMsg = result.error || "An error occurred";
            setError(errorMsg);
            toast.error(options?.errorMessage || errorMsg);
            options?.onError?.(errorMsg);
          }
        } catch (err) {
          const errorMsg =
            err instanceof Error ? err.message : "An unexpected error occurred";
          setError(errorMsg);
          toast.error(options?.errorMessage || errorMsg);
          options?.onError?.(errorMsg);
        }
      });
    },
    [action, options],
  );

  return {
    execute,
    error,
    isPending,
  };
}
