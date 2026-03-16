import { describe, expect, it } from "@jest/globals";
import {
  buildPersistedToolInvocations,
  extractPersistedToolInvocations,
} from "@/lib/chat/persisted-tool-invocations";

describe("persisted tool invocations", () => {
  it("merges tool calls with tool results for persistence", () => {
    expect(
      buildPersistedToolInvocations(
        [
          {
            toolCallId: "tool-1",
            toolName: "reply_to_review",
            input: { reviewId: "review-1" },
          },
        ],
        [
          {
            toolCallId: "tool-1",
            output: { reviewId: "review-1", reply: "Thanks" },
          },
        ],
      ),
    ).toEqual([
      {
        type: "tool-invocation",
        toolInvocationId: "tool-1",
        toolName: "reply_to_review",
        args: { reviewId: "review-1" },
        state: "result",
        result: { reviewId: "review-1", reply: "Thanks" },
      },
    ]);
  });

  it("supports legacy raw tool-call arrays", () => {
    expect(
      extractPersistedToolInvocations([
        {
          toolCallId: "tool-2",
          toolName: "get_business_stats",
          input: {},
        },
      ]),
    ).toEqual([
      {
        type: "tool-invocation",
        toolInvocationId: "tool-2",
        toolName: "get_business_stats",
        args: {},
        state: "pending",
        result: undefined,
      },
    ]);
  });

  it("supports structured payloads with toolInvocations", () => {
    expect(
      extractPersistedToolInvocations({
        toolInvocations: [
          {
            type: "tool-invocation",
            toolInvocationId: "tool-3",
            toolName: "create_post",
            args: { topic: "offer" },
            state: "result",
            result: { content: "Promo post" },
          },
        ],
      }),
    ).toEqual([
      {
        type: "tool-invocation",
        toolInvocationId: "tool-3",
        toolName: "create_post",
        args: { topic: "offer" },
        state: "result",
        result: { content: "Promo post" },
      },
    ]);
  });
});
