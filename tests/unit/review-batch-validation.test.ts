import { describe, expect, it } from "@jest/globals";
import { validateReviewBatchSelection } from "@/lib/reviews/review-batch-validation";

describe("validateReviewBatchSelection", () => {
  it("deduplicates requested review IDs", () => {
    expect(
      validateReviewBatchSelection(
        ["review-1", "review-1", "review-2"],
        ["review-1", "review-2"],
      ),
    ).toEqual({
      uniqueReviewIds: ["review-1", "review-2"],
      invalidReviewIds: [],
      isValid: true,
    });
  });

  it("flags review IDs missing from the matched location set", () => {
    expect(
      validateReviewBatchSelection(
        ["review-1", "review-2", "review-3"],
        ["review-1"],
      ),
    ).toEqual({
      uniqueReviewIds: ["review-1", "review-2", "review-3"],
      invalidReviewIds: ["review-2", "review-3"],
      isValid: false,
    });
  });
});
