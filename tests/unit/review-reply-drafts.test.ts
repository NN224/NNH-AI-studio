import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { saveReviewReplyDraftForApproval } from "@/lib/reviews/review-reply-drafts";
import { mockDb } from "../setup";

describe("saveReviewReplyDraftForApproval", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.update.mockReturnThis();
    mockDb.set.mockReturnThis();
    mockDb.where.mockReturnThis();
    mockDb.insert.mockReturnThis();
    mockDb.values.mockReturnThis();
  });

  it("stores the draft on the review and creates a pending approval action", async () => {
    await saveReviewReplyDraftForApproval({
      database: mockDb as any,
      locationId: "550e8400-e29b-41d4-a716-446655440000",
      reviewId: "11111111-1111-4111-8111-111111111111",
      reviewerName: "Alice",
      starRating: 4,
      comment: "Great service",
      draftReply: "Thanks for your feedback!",
      reasoning: "Auto-post failed, saved as draft.",
      confidenceScore: 0.7,
      priority: "medium",
      metadata: {
        autoPostFailureReason: "token_refresh_failed",
      },
    });

    expect(mockDb.update).toHaveBeenCalled();
    expect(mockDb.insert).toHaveBeenCalled();
    expect(mockDb.values).toHaveBeenCalledWith(
      expect.objectContaining({
        locationId: "550e8400-e29b-41d4-a716-446655440000",
        actionType: "reply_to_review",
        status: "pending_approval",
        requiresApproval: true,
        actionData: expect.objectContaining({
          reviewId: "11111111-1111-4111-8111-111111111111",
          draftReply: "Thanks for your feedback!",
          autoPostFailureReason: "token_refresh_failed",
        }),
      }),
    );
  });
});
