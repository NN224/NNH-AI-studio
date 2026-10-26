import { describe, expect, test } from "@jest/globals";
import { shouldCountChatMessage } from "@/lib/ai/chat-usage";

describe("shouldCountChatMessage", () => {
  test("an answer with text counts", () => {
    expect(shouldCountChatMessage("stop", "Here is your summary", 0)).toBe(
      true,
    );
  });
  test("a tool call without text counts", () => {
    expect(shouldCountChatMessage("tool-calls", "", 1)).toBe(true);
  });
  test("a failed or empty turn is free", () => {
    expect(shouldCountChatMessage("error", "partial", 0)).toBe(false);
    expect(shouldCountChatMessage("stop", "   ", 0)).toBe(false);
    expect(shouldCountChatMessage(undefined, undefined, 0)).toBe(false);
  });
});
