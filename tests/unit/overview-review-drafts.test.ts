import { describe, expect, it } from "@jest/globals";
import {
  dedupeDraftsByReviewIdNewestFirst,
  getPendingReplyActionDraftStatus,
  isDraftAwaitingApproval,
} from "@/lib/reviews/overview-review-drafts";

describe("overview-review-drafts", () => {
  it("treats pending and edited drafts as awaiting approval", () => {
    expect(isDraftAwaitingApproval("pending")).toBe(true);
    expect(isDraftAwaitingApproval("edited")).toBe(true);
    expect(isDraftAwaitingApproval("approved")).toBe(false);
    expect(isDraftAwaitingApproval("rejected")).toBe(false);
  });

  it("maps modified agent actions to edited display status", () => {
    expect(getPendingReplyActionDraftStatus("modify")).toBe("edited");
    expect(getPendingReplyActionDraftStatus("approve")).toBe("pending");
    expect(getPendingReplyActionDraftStatus(null)).toBe("pending");
  });

  it("keeps the newest draft when multiple rows target the same review", () => {
    const newest = {
      reviewId: "review-1",
      createdAt: new Date("2026-03-15T09:30:00.000Z"),
      source: "agent_action",
    };
    const older = {
      reviewId: "review-1",
      createdAt: new Date("2026-03-15T08:30:00.000Z"),
      source: "review_draft",
    };
    const other = {
      reviewId: "review-2",
      createdAt: new Date("2026-03-15T07:30:00.000Z"),
      source: "review_draft",
    };

    expect(dedupeDraftsByReviewIdNewestFirst([older, newest, other])).toEqual([
      newest,
      other,
    ]);
  });
});
