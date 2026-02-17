// lib/auth/cached-auth.ts
// Cached authentication helpers to prevent repeated auth checks
// Uses React cache() to memoize auth state for the duration of a request

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

/**
 * Cached user result type
 */
export type CachedAuthResult = {
  user: User | null;
  userId: string | null;
  isAuthenticated: boolean;
};

/**
 * Get cached authenticated user for the current request
 *
 * Uses React cache() to ensure we only call supabase.auth.getUser() once
 * per request, even if multiple data functions need auth info.
 *
 * @returns {Promise<CachedAuthResult>} Cached auth result
 *
 * @example
 * ```tsx
 * // In app/data/locations.ts
 * const { user, userId, isAuthenticated } = await getCachedAuth();
 * if (!isAuthenticated) return null;
 * // Use userId for queries...
 * ```
 */
export const getCachedAuth = cache(async (): Promise<CachedAuthResult> => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      user: null,
      userId: null,
      isAuthenticated: false,
    };
  }

  return {
    user,
    userId: user.id,
    isAuthenticated: true,
  };
});

/**
 * Get cached user ID (shorthand for common use case)
 *
 * @returns {Promise<string | null>} User ID or null if not authenticated
 */
export const getCachedUserId = cache(async (): Promise<string | null> => {
  const { userId } = await getCachedAuth();
  return userId;
});

/**
 * Require authentication - throws if not authenticated
 *
 * Use in data functions that should always require auth.
 *
 * @throws {Error} If user is not authenticated
 * @returns {Promise<User>} Authenticated user
 *
 * @example
 * ```tsx
 * const user = await requireAuth();
 * // user is guaranteed to be defined here
 * ```
 */
export const requireAuth = cache(async (): Promise<User> => {
  const { user, isAuthenticated } = await getCachedAuth();

  if (!isAuthenticated || !user) {
    throw new Error("Authentication required");
  }

  return user;
});
