import { describe, expect, it } from "@jest/globals";
import { getPendingReplyActionIdsForReview } from "@/lib/reviews/review-agent-actions";

describe("getPendingReplyActionIdsForReview", () => {
  it("returns action IDs for the matching review only", () => {
    expect(
      getPendingReplyActionIdsForReview(
        [
          {
            id: "action-1",
            actionData: { reviewId: "review-1", draftReply: "Thanks" },
          },
          {
            id: "action-2",
            actionData: { reviewId: "review-2", draftReply: "Sorry" },
          },
          {
            id: "action-3",
            actionData: { draftReply: "Missing review id" },
          },
        ],
        "review-2",
      ),
    ).toEqual(["action-2"]);
  });
});
