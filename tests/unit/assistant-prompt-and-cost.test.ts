import { describe, expect, it } from "@jest/globals";
import { sanitizePromptParam } from "@/app/(dashboard)/dashboard/locations/[id]/_components/chat/prompt-param";
import {
  starterCostKey,
  type AssistantQuotas,
} from "@/app/(dashboard)/dashboard/locations/[id]/_components/chat/starter-cost";

describe("sanitizePromptParam", () => {
  it("trims a string and rejects other shapes", () => {
    expect(sanitizePromptParam("  hello ")).toBe("hello");
    expect(sanitizePromptParam(undefined)).toBe("");
    expect(sanitizePromptParam(["a", "b"])).toBe("");
    expect(sanitizePromptParam("   ")).toBe("");
  });

  it("rejects text over the limit", () => {
    expect(sanitizePromptParam("a".repeat(1000))).toHaveLength(1000);
    expect(sanitizePromptParam("a".repeat(1001))).toBe("");
  });
});

describe("starterCostKey", () => {
  const limited: AssistantQuotas = {
    chatLimited: true,
    replies: { remaining: 3, limit: 15 },
    posts: { remaining: 2, limit: 5 },
  };

  it("picks the cost by what the starter can spend", () => {
    expect(starterCostKey("reply_unhappy", limited)).toBe("starter_cost_reply");
    expect(starterCostKey("weekend_post", limited)).toBe("starter_cost_post");
    expect(starterCostKey("numbers", limited)).toBe("starter_cost_message");
  });

  it("falls back to a plain message when that quota is unlimited", () => {
    const noReplyLimit = { ...limited, replies: null };
    expect(starterCostKey("draft_replies", noReplyLimit)).toBe(
      "starter_cost_message",
    );
  });

  it("says nothing on plans without a chat limit", () => {
    expect(
      starterCostKey("post", {
        chatLimited: false,
        replies: null,
        posts: null,
      }),
    ).toBeNull();
  });
});
