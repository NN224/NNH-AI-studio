// lib/constants.ts
/**
 * Shared Constants
 *
 * Centralized configuration values used across the application.
 * Keep related constants grouped together.
 */

// ============================================================================
// AI Learning Configuration
// ============================================================================

export const AI_LEARNING_CONFIG = {
  /**
   * Number of edits/preferences needed to reach "Expert Level" in AI learning.
   * Used to calculate learning progress percentage.
   *
   * Formula: min(100, (totalEdits / EDITS_FOR_MASTERY) * 100)
   */
  EDITS_FOR_MASTERY: 30,
} as const;

// ============================================================================
// Storage Configuration
// ============================================================================

/**
 * `cacheControl` sent with every Supabase Storage upload — how long browsers
 * and CDNs may reuse an object before re-fetching it.
 *
 * Every re-fetch is Supabase egress, and an exhausted egress quota is what took
 * this project offline. Object paths are keyed by location and media id and are
 * replaced via upsert rather than mutated in place, so a long TTL is safe.
 *
 * Lives here rather than in lib/supabase/media-storage.ts because client
 * components need it too, and that module pulls in the service-role client.
 */
export const STORAGE_CACHE_CONTROL_SECONDS = String(60 * 60 * 24 * 365); // سنة
