export interface ReviewBatchValidationResult {
  uniqueReviewIds: string[];
  invalidReviewIds: string[];
  isValid: boolean;
}

export function validateReviewBatchSelection(
  requestedReviewIds: string[],
  matchedReviewIds: string[],
): ReviewBatchValidationResult {
  const uniqueReviewIds = Array.from(new Set(requestedReviewIds));
  const matchedReviewIdSet = new Set(matchedReviewIds);

  const invalidReviewIds = uniqueReviewIds.filter(
    (reviewId) => !matchedReviewIdSet.has(reviewId),
  );

  return {
    uniqueReviewIds,
    invalidReviewIds,
    isValid: invalidReviewIds.length === 0,
  };
}
