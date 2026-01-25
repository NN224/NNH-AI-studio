/**
 * Internal logic for confidence calculation
 * Exported for unit testing
 */
export function calculateReplyConfidence(
  rating: number,
  reply: string,
): number {
  // Calculate confidence based on rating and content quality
  let confidence = 0.7; // Base confidence

  if (rating >= 4) {
    confidence += 0.1; // Positive reviews are easier
  } else if (rating <= 2) {
    confidence -= 0.1; // Negative reviews need care
  }

  if (reply.length > 50 && reply.length < 200) {
    confidence += 0.08; // Good length
  }

  // Ensure confidence is between 0.65 and 0.88
  return Math.max(0.65, Math.min(0.88, confidence));
}
