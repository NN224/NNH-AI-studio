/**
 * Rating Math Helpers
 * Pure mathematical calculations for review ratings and recovery.
 */

/**
 * Calculates the smallest integer number of 5-star reviews needed
 * to raise a location's average rating from `currentAvg` to `target`.
 *
 * Exact formula:
 * (currentAvg * totalReviews + 5 * n) / (totalReviews + n) >= target
 * => n * (5 - target) >= totalReviews * (target - currentAvg)
 * => n >= (totalReviews * (target - currentAvg)) / (5 - target)
 *
 * Returns null if target >= 5, target <= currentAvg (already reached),
 * or target > 5.
 */
export function fiveStarReviewsNeeded(
  currentAvg: number,
  totalReviews: number,
  target: number,
): number | null {
  if (target > 5 || target >= 5 || currentAvg >= target) {
    return null;
  }

  if (totalReviews <= 0) {
    return 1;
  }

  const raw = (totalReviews * (target - currentAvg)) / (5 - target);
  // Mitigate floating point rounding error like 10.000000000000002
  const needed = Math.ceil(raw - 1e-9);

  return needed <= 0 ? null : needed;
}
