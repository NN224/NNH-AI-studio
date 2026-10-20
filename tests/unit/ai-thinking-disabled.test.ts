import { describe, expect, it } from "@jest/globals";
import { withThinkingDisabled } from "@/lib/ai/config";

describe("withThinkingDisabled", () => {
  it("adds thinking disabled when the SDK left it out", () => {
    const out = JSON.parse(
      withThinkingDisabled(JSON.stringify({ model: "m", max_tokens: 600 })),
    ) as Record<string, unknown>;
    expect(out.thinking).toEqual({ type: "disabled" });
    expect(out.max_tokens).toBe(600);
  });

  it("keeps an explicit thinking request", () => {
    const body = JSON.stringify({ thinking: { type: "adaptive" } });
    expect(withThinkingDisabled(body)).toBe(body);
  });

  it("leaves non-JSON bodies alone", () => {
    expect(withThinkingDisabled("not json")).toBe("not json");
  });
});
