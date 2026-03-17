export type OverviewDraftStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "edited";

type DraftWithReviewIdAndCreatedAt = {
  reviewId: string;
  createdAt: Date;
};

export function isDraftAwaitingApproval(status: string): boolean {
  return status === "pending" || status === "edited";
}

export function getPendingReplyActionDraftStatus(
  userDecision: unknown,
): OverviewDraftStatus {
  return userDecision === "modify" ? "edited" : "pending";
}

export function dedupeDraftsByReviewIdNewestFirst<
  T extends DraftWithReviewIdAndCreatedAt,
>(drafts: T[]): T[] {
  const latestByReviewId = new Map<string, T>();

  for (const draft of [...drafts].sort(
    (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
  )) {
    if (!latestByReviewId.has(draft.reviewId)) {
      latestByReviewId.set(draft.reviewId, draft);
    }
  }

  return Array.from(latestByReviewId.values());
}
