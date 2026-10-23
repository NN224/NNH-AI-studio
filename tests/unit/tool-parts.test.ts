import { describe, expect, it } from "@jest/globals";
import { normalizeToolPart } from "@/app/(dashboard)/dashboard/locations/[id]/_components/chat/tool-parts";

describe("normalizeToolPart", () => {
  it("reads an AI SDK v6 tool part with output", () => {
    expect(
      normalizeToolPart({
        type: "tool-update_location_info",
        toolCallId: "call_1",
        state: "output-available",
        input: { phone: "+971" },
        output: { requiresApproval: true },
      }),
    ).toEqual({
      toolInvocationId: "call_1",
      toolName: "update_location_info",
      args: { phone: "+971" },
      state: "result",
      result: { requiresApproval: true },
    });
  });

  it("treats a v6 part still receiving input as pending", () => {
    expect(
      normalizeToolPart({
        type: "tool-get_reviews",
        toolCallId: "c",
        state: "input-available",
        input: {},
      })?.state,
    ).toBe("pending");
  });

  it("maps a v6 error part to error", () => {
    const tool = normalizeToolPart({
      type: "dynamic-tool",
      toolName: "x",
      toolCallId: "c",
      state: "output-error",
      errorText: "boom",
    });
    expect(tool?.state).toBe("error");
    expect(tool?.toolName).toBe("x");
  });

  it("keeps reading persisted legacy tool-invocation parts", () => {
    expect(
      normalizeToolPart({
        type: "tool-invocation",
        toolInvocationId: "t1",
        toolName: "get_reviews",
        args: {},
        state: "result",
        result: [1],
      }),
    ).toMatchObject({ toolName: "get_reviews", state: "result", result: [1] });
  });

  it("ignores text, reasoning and step parts", () => {
    expect(normalizeToolPart({ type: "text", text: "hi" })).toBeNull();
    expect(normalizeToolPart({ type: "step-start" })).toBeNull();
    expect(normalizeToolPart({ type: "reasoning", text: "" })).toBeNull();
  });
});
