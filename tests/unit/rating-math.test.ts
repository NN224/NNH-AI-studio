import { describe, expect, it } from "@jest/globals";
import { fiveStarReviewsNeeded, ratingAfter } from "@/lib/reviews/rating-math";

describe("fiveStarReviewsNeeded", () => {
  it("calculates exact reviews needed for real case: avg 4.3 with 1,178 reviews to targets 4.4 and 4.5", () => {
    // Target 4.4
    const neededFor44 = fiveStarReviewsNeeded(4.3, 1178, 4.4);
    expect(neededFor44).toBe(197);

    // Verify boundary condition
    expect(ratingAfter(4.3, 1178, 197)).toBeGreaterThanOrEqual(4.4);
    expect(ratingAfter(4.3, 1178, 196)).toBeLessThan(4.4);

    // Target 4.5
    const neededFor45 = fiveStarReviewsNeeded(4.3, 1178, 4.5);
    expect(neededFor45).toBe(472);

    // Verify boundary condition
    expect(ratingAfter(4.3, 1178, 472)).toBeGreaterThanOrEqual(4.5);
    expect(ratingAfter(4.3, 1178, 471)).toBeLessThan(4.5);
  });

  it("returns null if target is already reached or exceeded", () => {
    expect(fiveStarReviewsNeeded(4.5, 100, 4.5)).toBeNull();
    expect(fiveStarReviewsNeeded(4.6, 100, 4.5)).toBeNull();
  });

  it("returns null if target is impossible (>= 5.0)", () => {
    expect(fiveStarReviewsNeeded(4.3, 100, 5.0)).toBeNull();
    expect(fiveStarReviewsNeeded(4.3, 100, 5.2)).toBeNull();
  });

  it("handles exact integer boundaries without floating-point error", () => {
    // (4.0 * 10 + 5 * 10) / 20 = 4.5
    expect(fiveStarReviewsNeeded(4.0, 10, 4.5)).toBe(10);
  });

  it("handles 0 total reviews", () => {
    expect(fiveStarReviewsNeeded(0, 0, 4.5)).toBe(1);
  });
});

describe("ratingAfter", () => {
  it("computes accurate resulting average rating after adding 5-star reviews", () => {
    expect(ratingAfter(4.0, 10, 10)).toBe(4.5);
    expect(ratingAfter(4.3, 1178, 0)).toBe(4.3);
  });

  it("handles empty total gracefully", () => {
    expect(ratingAfter(4.0, 0, 0)).toBe(4.0);
  });
});
