// ============================================================================
// Constants
// ============================================================================

/**
 * Base confidence score for AI-generated replies
 * Starting point before adjustments based on rating and content quality
 */
const BASE_CONFIDENCE = 0.7;

/**
 * Confidence adjustment for positive reviews (rating >= 4)
 * Positive reviews are typically easier to respond to with confidence
 */
const POSITIVE_DELTA = 0.1;

/**
 * Confidence adjustment for negative reviews (rating <= 2)
 * Negative reviews require more care and reduce confidence
 */
const NEGATIVE_DELTA = 0.1;

/**
 * Minimum reply length for quality bonus (characters)
 */
const LENGTH_MIN = 50;

/**
 * Maximum reply length for quality bonus (characters)
 */
const LENGTH_MAX = 200;

/**
 * Bonus confidence for replies within optimal length range
 * Rewards well-sized, not-too-short, not-too-long replies
 */
const LENGTH_BONUS = 0.08;

/**
 * Minimum allowed confidence score
 * Ensures we never show unrealistically low confidence
 */
const CONFIDENCE_MIN = 0.65;

/**
 * Maximum allowed confidence score
 * Ensures we never show overconfident scores
 */
const CONFIDENCE_MAX = 0.88;

// ============================================================================
// Function
// ============================================================================

/**
 * Calculate confidence score for AI-generated reply
 *
 * Computes a confidence value (0.0-1.0) based on the review rating and reply quality.
 * Higher ratings and optimal reply lengths increase confidence.
 *
 * @param rating - Review star rating (typically 1-5)
 * @param reply - Generated reply text content
 * @returns Confidence score between CONFIDENCE_MIN (0.65) and CONFIDENCE_MAX (0.88)
 *
 * @example
 * ```ts
 * const confidence = calculateReplyConfidence(5, "Thank you for your feedback!");
 * // Returns ~0.8 (BASE_CONFIDENCE + POSITIVE_DELTA)
 *
 * const lowConfidence = calculateReplyConfidence(1, "We apologize...");
 * // Returns ~0.65 (BASE_CONFIDENCE - NEGATIVE_DELTA, clamped to min)
 *
 * const optimalLength = calculateReplyConfidence(4, "A".repeat(100));
 * // Returns ~0.88 (BASE_CONFIDENCE + POSITIVE_DELTA + LENGTH_BONUS, clamped to max)
 * ```
 */
export function calculateReplyConfidence(
  rating: number,
  reply: string,
): number {
  // Calculate confidence based on rating and content quality
  let confidence = BASE_CONFIDENCE;

  if (rating >= 4) {
    confidence += POSITIVE_DELTA; // Positive reviews are easier
  } else if (rating <= 2) {
    confidence -= NEGATIVE_DELTA; // Negative reviews need care
  }

  if (reply.length > LENGTH_MIN && reply.length < LENGTH_MAX) {
    confidence += LENGTH_BONUS; // Good length
  }

  // Ensure confidence is between min and max
  return Math.max(CONFIDENCE_MIN, Math.min(CONFIDENCE_MAX, confidence));
}
