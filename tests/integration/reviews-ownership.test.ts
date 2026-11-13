import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { triggerBatchReplyAction } from "@/app/actions/reviews";
import { mockDb } from "../setup";

describe("Reviews Actions - Ownership Enforcement", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.select.mockReturnThis();
    mockDb.from.mockReturnThis();
    mockDb.where.mockReturnThis();
    mockDb.limit.mockResolvedValue([]);
  });

  it("rejects batch reply when any selected review belongs to another location", async () => {
    const locationId = "550e8400-e29b-41d4-a716-446655440000";
    const firstReviewId = "11111111-1111-4111-8111-111111111111";
    const secondReviewId = "22222222-2222-4222-8222-222222222222";

    mockDb.limit
      .mockResolvedValueOnce([{ accountId: "account-1", isLiveOnGoogle: true }])
      .mockResolvedValueOnce([{ profileId: "test-user-id" }])
      .mockResolvedValueOnce([{ id: firstReviewId }]);

    const result = await triggerBatchReplyAction({
      locationId,
      reviewIds: [firstReviewId, secondReviewId],
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "One or more selected reviews do not belong to this location.",
    );
  });
});
