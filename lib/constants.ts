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
