interface AgentActionWithReviewPayload {
  id: string;
  actionData: unknown;
}

export interface ReplyReviewActionData {
  reviewId: string | null;
  reviewerName: string | null;
  starRating: number | null;
  comment: string | null;
  draftReply: string | null;
  postedReply: string | null;
}

export function extractReviewIdFromActionData(
  actionData: unknown,
): string | null {
  if (actionData === null || typeof actionData !== "object") {
    return null;
  }

  const reviewId = (actionData as { reviewId?: unknown }).reviewId;
  return typeof reviewId === "string" && reviewId.trim() !== ""
    ? reviewId
    : null;
}

export function parseReplyReviewActionData(
  actionData: unknown,
): ReplyReviewActionData {
  if (actionData === null || typeof actionData !== "object") {
    return {
      reviewId: null,
      reviewerName: null,
      starRating: null,
      comment: null,
      draftReply: null,
      postedReply: null,
    };
  }

  const payload = actionData as Record<string, unknown>;
  const starRating =
    typeof payload.starRating === "number" && !Number.isNaN(payload.starRating)
      ? payload.starRating
      : null;

  return {
    reviewId: extractReviewIdFromActionData(actionData),
    reviewerName:
      typeof payload.reviewerName === "string" &&
      payload.reviewerName.trim() !== ""
        ? payload.reviewerName
        : null,
    starRating,
    comment: typeof payload.comment === "string" ? payload.comment : null,
    draftReply:
      typeof payload.draftReply === "string" && payload.draftReply.trim() !== ""
        ? payload.draftReply
        : null,
    postedReply:
      typeof payload.postedReply === "string" &&
      payload.postedReply.trim() !== ""
        ? payload.postedReply
        : null,
  };
}

export function getPendingReplyActionIdsForReview(
  actions: AgentActionWithReviewPayload[],
  reviewId: string,
): string[] {
  return actions
    .filter(
      (action) => extractReviewIdFromActionData(action.actionData) === reviewId,
    )
    .map((action) => action.id);
}
