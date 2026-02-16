// lib/cache.ts
// Redis-based caching utilities for expensive operations
// Uses Upstash Redis for serverless-compatible caching

import { Redis } from "@upstash/redis";
import { logWarn } from "@/lib/logger";

const url = process.env.UPSTASH_REDIS_REST_URL ?? "";
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? "";

// Initialize Redis client
const redis = url !== "" && token !== "" ? new Redis({ url, token }) : null;

// Check if caching is enabled
export const isCacheEnabled = Boolean(redis);

/**
 * Cache key prefixes for different data types
 */
export const CachePrefix = {
  PERFORMANCE: "perf",
  LOCATION: "loc",
  REVIEWS: "rev",
  SYNC_STATUS: "sync",
} as const;

/**
 * Default TTL values (in seconds)
 */
export const CacheTTL = {
  SHORT: 60 * 5, // 5 minutes
  MEDIUM: 60 * 15, // 15 minutes
  LONG: 60 * 60, // 1 hour
  DAY: 60 * 60 * 24, // 24 hours
} as const;

/**
 * Get cached data
 * @param key - Cache key
 * @returns Cached data or null if not found
 */
export async function getCache<T>(key: string): Promise<T | null> {
  if (redis === null) return null;

  try {
    const data = await redis.get<T>(key);
    return data;
  } catch (error) {
    logWarn("[Cache] Get error", { action: "cache.get", error });
    return null;
  }
}

/**
 * Set cached data with TTL
 * @param key - Cache key
 * @param data - Data to cache
 * @param ttl - Time to live in seconds (default: 15 minutes)
 */
export async function setCache<T>(
  key: string,
  data: T,
  ttl: number = CacheTTL.MEDIUM,
): Promise<void> {
  if (redis === null) return;

  try {
    await redis.set(key, data, { ex: ttl });
  } catch (error) {
    logWarn("[Cache] Set error", { action: "cache.set", error });
  }
}

/**
 * Delete cached data
 * @param key - Cache key or pattern
 */
export async function deleteCache(key: string): Promise<void> {
  if (redis === null) return;

  try {
    await redis.del(key);
  } catch (error) {
    logWarn("[Cache] Delete error", { action: "cache.del", error });
  }
}

/**
 * Delete multiple cached keys by pattern
 * @param pattern - Key pattern (e.g., "perf:location:*")
 */
export async function deleteCachePattern(pattern: string): Promise<void> {
  if (redis === null) return;

  try {
    // Note: SCAN with pattern matching
    // For production, consider using a more efficient approach
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await Promise.all(keys.map((key) => redis.del(key)));
    }
  } catch (error) {
    logWarn("[Cache] Delete pattern error", {
      action: "cache.delPattern",
      error,
    });
  }
}

/**
 * Get or set cache (fetch if not cached)
 * @param key - Cache key
 * @param fetcher - Function to fetch data if not cached
 * @param ttl - Time to live in seconds
 * @returns Cached or freshly fetched data
 */
export async function getOrSetCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl: number = CacheTTL.MEDIUM,
): Promise<T> {
  // Try to get from cache
  const cached = await getCache<T>(key);
  if (cached !== null) {
    return cached;
  }

  // Fetch fresh data
  const data = await fetcher();

  // Store in cache (non-blocking)
  setCache(key, data, ttl).catch(() => {
    // Ignore cache errors, data was fetched successfully
  });

  return data;
}

/**
 * Create a cache key with prefix
 * @param prefix - Cache prefix
 * @param parts - Key parts to join
 */
export function createCacheKey(
  prefix: keyof typeof CachePrefix,
  ...parts: string[]
): string {
  return [CachePrefix[prefix], ...parts].join(":");
}

/**
 * Sync progress tracking
 * Stores real-time progress of sync operations
 */
export interface SyncProgress {
  userId: string;
  status: "pending" | "syncing" | "completed" | "failed";
  totalLocations: number;
  syncedLocations: number;
  currentLocation?: string;
  startedAt: string;
  completedAt?: string;
  errors: Array<{ locationId: string; error: string }>;
}

export const syncProgressCache = {
  /**
   * Get cache key for user sync progress
   */
  key: (userId: string): string => createCacheKey("SYNC_STATUS", userId),

  /**
   * Get current sync progress
   */
  get: (userId: string): Promise<SyncProgress | null> =>
    getCache<SyncProgress>(syncProgressCache.key(userId)),

  /**
   * Initialize sync progress
   */
  start: async (
    userId: string,
    totalLocations: number,
  ): Promise<SyncProgress> => {
    const progress: SyncProgress = {
      userId,
      status: "syncing",
      totalLocations,
      syncedLocations: 0,
      startedAt: new Date().toISOString(),
      errors: [],
    };
    await setCache(syncProgressCache.key(userId), progress, CacheTTL.SHORT);
    return progress;
  },

  /**
   * Update sync progress
   */
  update: async (
    userId: string,
    update: Partial<Omit<SyncProgress, "userId" | "startedAt">>,
  ): Promise<SyncProgress | null> => {
    const current = await syncProgressCache.get(userId);
    if (!current) return null;

    const updated: SyncProgress = {
      ...current,
      ...update,
    };
    await setCache(syncProgressCache.key(userId), updated, CacheTTL.SHORT);
    return updated;
  },

  /**
   * Mark sync as completed
   */
  complete: async (userId: string): Promise<SyncProgress | null> => {
    return syncProgressCache.update(userId, {
      status: "completed",
      completedAt: new Date().toISOString(),
    });
  },

  /**
   * Mark sync as failed
   */
  fail: async (userId: string, error: string): Promise<SyncProgress | null> => {
    const current = await syncProgressCache.get(userId);
    return syncProgressCache.update(userId, {
      status: "failed",
      completedAt: new Date().toISOString(),
      errors: [...(current?.errors || []), { locationId: "global", error }],
    });
  },

  /**
   * Add error to sync progress
   */
  addError: async (
    userId: string,
    locationId: string,
    error: string,
  ): Promise<SyncProgress | null> => {
    const current = await syncProgressCache.get(userId);
    return syncProgressCache.update(userId, {
      errors: [...(current?.errors || []), { locationId, error }],
    });
  },

  /**
   * Clear sync progress
   */
  clear: (userId: string): Promise<void> =>
    deleteCache(syncProgressCache.key(userId)),
};

/**
 * Performance metrics cache helper
 * Specifically for Google Business Profile performance data
 */
export const performanceCache = {
  /**
   * Get cache key for location performance
   */
  key: (locationId: string, daysBack: number): string =>
    createCacheKey("PERFORMANCE", locationId, daysBack.toString()),

  /**
   * Get cached performance metrics
   */
  get: <T>(locationId: string, daysBack: number): Promise<T | null> =>
    getCache<T>(performanceCache.key(locationId, daysBack)),

  /**
   * Set cached performance metrics
   */
  set: <T>(locationId: string, daysBack: number, data: T): Promise<void> =>
    setCache(performanceCache.key(locationId, daysBack), data, CacheTTL.MEDIUM),

  /**
   * Invalidate all performance cache for a location
   */
  invalidate: (locationId: string): Promise<void> =>
    deleteCachePattern(`${CachePrefix.PERFORMANCE}:${locationId}:*`),
};
