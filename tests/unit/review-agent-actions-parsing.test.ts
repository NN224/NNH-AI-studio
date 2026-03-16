import { describe, expect, it } from "@jest/globals";
import { parseReplyReviewActionData } from "@/lib/reviews/review-agent-actions";

describe("parseReplyReviewActionData", () => {
  it("extracts pending draft data from agent action payloads", () => {
    expect(
      parseReplyReviewActionData({
        reviewId: "11111111-1111-4111-8111-111111111111",
        reviewerName: "Alice",
        starRating: 3,
        comment: "Service was slow",
        draftReply: "Thanks for your feedback.",
      }),
    ).toEqual({
      reviewId: "11111111-1111-4111-8111-111111111111",
      reviewerName: "Alice",
      starRating: 3,
      comment: "Service was slow",
      draftReply: "Thanks for your feedback.",
      postedReply: null,
    });
  });

  it("returns null fields for invalid payloads", () => {
    expect(parseReplyReviewActionData(null)).toEqual({
      reviewId: null,
      reviewerName: null,
      starRating: null,
      comment: null,
      draftReply: null,
      postedReply: null,
    });
  });
});
