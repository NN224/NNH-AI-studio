// `jest` stays global so next/jest hoists the jest.mock calls below.
import { beforeEach, describe, expect, it } from "@jest/globals";
import { mockDb } from "../setup";
import { agentTools } from "@/lib/ai/tools";
import { getReplyApprovalPayload } from "@/app/(dashboard)/dashboard/locations/[id]/_components/chat/tool-result-renderer";

jest.mock("@/lib/ai/generate-reply", () => ({
  generateReviewReply: jest.fn(async () => ({
    success: true,
    reply: "Thank you for the five stars.",
  })),
}));

jest.mock("@/lib/billing-gate", () => ({
  assertQuota: jest.fn(async () => undefined),
}));

type ExecutableTool = {
  execute: (input: Record<string, unknown>) => Promise<Record<string, unknown>>;
};

const reviewId = "11111111-1111-1111-1111-111111111111";
const locationId = "22222222-2222-2222-2222-222222222222";
const photoId = "33333333-3333-3333-3333-333333333333";

function run(
  name: keyof typeof agentTools,
  input: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  return (agentTools[name] as unknown as ExecutableTool).execute(input);
}

describe("generate_multi_strategy_reply on a rating-only review", () => {
  beforeEach(() => {
    (mockDb as unknown as { query: unknown }).query = {
      reviews: {
        findFirst: jest.fn(async () => ({
          id: reviewId,
          locationId,
          reviewerName: "Sara",
          starRating: 5,
          comment: null,
          location: {
            locationName: "Cafe",
            businessDna: { voiceTone: "friendly" },
            account: { profileId: "owner-1" },
          },
        })),
      },
    };
  });

  it("returns drafts that render as the reply approval card, not a failed step", async () => {
    const result = await run("generate_multi_strategy_reply", { reviewId });

    expect(result.success).toBe(true);
    expect(getReplyApprovalPayload(result)).toEqual({
      reviewId,
      reply: "Thank you for the five stars.",
    });
  });
});

describe("create_post with a synced profile photo", () => {
  it("puts the photo's Google URL in the approval payload", async () => {
    const url = "https://lh3.googleusercontent.com/p/abc";
    mockDb.limit.mockImplementationOnce(() =>
      Promise.resolve([{ googleUrl: url }]),
    );

    const result = await run("create_post", {
      locationId,
      summary: "New on the menu",
      photoId,
    });

    expect(result.requiresConfirmation).toBe(true);
    expect(result.confirmationData).toEqual({
      locationId,
      summary: "New on the menu",
      callToAction: undefined,
      imageUrl: url,
    });
  });

  it("refuses a photo id that is not this location's photo", async () => {
    mockDb.limit.mockImplementationOnce(() => Promise.resolve([]));

    const result = await run("create_post", {
      locationId,
      summary: "New on the menu",
      photoId,
    });

    expect(result.success).toBe(false);
    expect(result.requiresConfirmation).toBeUndefined();
  });
});
