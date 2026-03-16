import { describe, expect, it } from "@jest/globals";
import { normalizeAutoReplyFlags } from "@/lib/reviews/auto-reply-settings";

describe("normalizeAutoReplyFlags", () => {
  it("defaults enabled legacy configs to positive-only", () => {
    expect(
      normalizeAutoReplyFlags({
        enabled: true,
        settings: null,
      }),
    ).toEqual({
      autoReplyPositive: true,
      autoReplyNegative: false,
      usedFallbackScope: true,
    });
  });

  it("defaults enabled empty scopes to positive-only", () => {
    expect(
      normalizeAutoReplyFlags({
        enabled: true,
        settings: {
          autoReplyPositive: false,
          autoReplyNegative: false,
        },
      }),
    ).toEqual({
      autoReplyPositive: true,
      autoReplyNegative: false,
      usedFallbackScope: true,
    });
  });

  it("preserves explicit scopes", () => {
    expect(
      normalizeAutoReplyFlags({
        enabled: true,
        settings: {
          autoReplyPositive: true,
          autoReplyNegative: true,
        },
      }),
    ).toEqual({
      autoReplyPositive: true,
      autoReplyNegative: true,
      usedFallbackScope: false,
    });
  });

  it("keeps disabled locations disabled", () => {
    expect(
      normalizeAutoReplyFlags({
        enabled: false,
        settings: null,
      }),
    ).toEqual({
      autoReplyPositive: false,
      autoReplyNegative: false,
      usedFallbackScope: false,
    });
  });
});
