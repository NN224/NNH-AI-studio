import { describe, expect, it } from "@jest/globals";
import {
  buildPersistedToolInvocations,
  extractPersistedToolInvocations,
} from "@/lib/chat/persisted-tool-invocations";
import { normalizeToolPart } from "@/app/(dashboard)/dashboard/locations/[id]/_components/chat/tool-parts";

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

  it("preserves resolution status through persistence extraction and normalization", () => {
    const persistedPayload = {
      toolInvocations: [
        {
          type: "tool-invocation",
          toolInvocationId: "tool-resolved-1",
          toolName: "reply_to_review",
          args: { reviewId: "review-42" },
          state: "result",
          result: { reviewId: "review-42", reply: "Thank you for the review!" },
          resolution: {
            status: "approved" as const,
            detail: "posted",
          },
        },
      ],
    };

    const extracted = extractPersistedToolInvocations(persistedPayload);
    expect(extracted).toHaveLength(1);
    expect(
      (extracted[0] as unknown as { resolution: unknown }).resolution,
    ).toEqual({
      status: "approved",
      detail: "posted",
    });

    const normalized = normalizeToolPart(extracted[0]);
    expect(normalized).not.toBeNull();
    expect(normalized?.resolution).toEqual({
      status: "approved",
      detail: "posted",
    });
  });
});
