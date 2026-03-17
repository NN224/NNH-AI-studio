import { describe, expect, it } from "@jest/globals";
import { generateChatTitle, shouldAutotitleChat } from "@/lib/chat/chat-titles";

describe("chat titles", () => {
  it("autotitles placeholder chat names", () => {
    expect(shouldAutotitleChat("New Chat", "assistant")).toBe(true);
    expect(shouldAutotitleChat("محادثة جديدة", "assistant")).toBe(true);
    expect(shouldAutotitleChat("assistant", "assistant")).toBe(true);
  });

  it("does not override a custom chat title", () => {
    expect(shouldAutotitleChat("Fix low ratings", "assistant")).toBe(false);
  });

  it("creates short human-readable titles from the first message", () => {
    expect(
      generateChatTitle(
        "Help me draft a reply for our recent three-star review on Google",
      ),
    ).toBe("Help me draft a reply for our recent...");
  });
});
