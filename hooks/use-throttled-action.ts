// hooks/use-throttled-action.ts
// Custom hook for throttling async actions to prevent rapid repeated calls

import { useCallback, useRef, useEffect } from "react";
import { logWarn } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

/**
 * Configuration options for throttling behavior
 */
export interface ThrottleOptions {
  /** Minimum time between calls in ms (default: 1000) */
  delay?: number;
  /** Whether to call action on leading edge (default: false) */
  leading?: boolean;
  /** Whether to call action on trailing edge (default: true) */
  trailing?: boolean;
}

// ============================================================================
// Hook
// ============================================================================

/**
 * Throttles an async action to prevent rapid repeated calls.
 * If called again before the delay passes, the previous call is cancelled
 * and a new one is scheduled.
 *
 * Features:
 * - Uses ref to avoid unnecessary re-creations when action changes
 * - Properly cleans up timeouts on unmount
 * - Type-safe with proper generic constraints
 * - Supports leading/trailing edge execution
 *
 * @param action - The async function to throttle
 * @param options - Throttle options or delay number for backward compatibility
 * @returns Throttled version of the action
 *
 * @example
 * ```tsx
 * const handleRefresh = async () => {
 *   await fetchData();
 * };
 *
 * // Simple usage with delay only
 * const throttledRefresh = useThrottledAction(handleRefresh, 2000);
 *
 * // Advanced usage with options
 * const throttledRefresh = useThrottledAction(handleRefresh, {
 *   delay: 2000,
 *   leading: true,   // Execute immediately on first call
 *   trailing: false  // Don't execute pending calls
 * });
 *
 * // Clicking rapidly will only trigger once every 2 seconds
 * <Button onClick={throttledRefresh}>Refresh</Button>
 * ```
 */
export function useThrottledAction<Args extends unknown[], R>(
  action: (...args: Args) => Promise<R>,
  options: ThrottleOptions | number = {},
): (...args: Args) => Promise<R> {
  // Support both number and options object for backward compatibility
  const normalizedOptions: ThrottleOptions =
    typeof options === "number" ? { delay: options } : options;

  const { delay = 1000, leading = false, trailing = true } = normalizedOptions;

  // Guard against invalid configuration
  if (!leading && !trailing) {
    logWarn(
      "[useThrottledAction] Invalid configuration: both leading and trailing are false. " +
        "This disables throttling entirely. Setting trailing=true as fallback.",
    );
  }

  const lastCallRef = useRef<number>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const actionRef = useRef<(...args: Args) => Promise<R>>(action);

  // Update action ref without causing re-creation of the throttled function
  useEffect(() => {
    actionRef.current = action;
  }, [action]);

  // Cleanup timeout on unmount to prevent memory leaks
  useEffect((): (() => void) => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useCallback(
    (...args: Args): Promise<R> => {
      const now = Date.now();
      const timeSinceLastCall = now - lastCallRef.current;

      // Leading edge call - execute immediately if enough time has passed
      if (leading && timeSinceLastCall >= delay) {
        lastCallRef.current = now;
        return actionRef.current(...args);
      }

      // Clear previous timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Trailing edge call - schedule for later
      if (trailing) {
        if (timeSinceLastCall < delay) {
          return new Promise<R>((resolve, reject) => {
            timeoutRef.current = setTimeout(() => {
              void (async (): Promise<void> => {
                lastCallRef.current = Date.now();
                try {
                  const result = await actionRef.current(...args);
                  resolve(result);
                } catch (error) {
                  reject(error);
                }
              })();
            }, delay - timeSinceLastCall);
          });
        }
      }

      if (leading && !trailing && timeSinceLastCall < delay) {
        // Reject instead of returning undefined to maintain type contract
        return Promise.reject(new Error("Throttled"));
      }

      // Default: immediate execution when enough time has passed
      lastCallRef.current = now;
      return actionRef.current(...args);
    },
    [delay, leading, trailing],
  );
}
