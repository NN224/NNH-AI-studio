import { describe, expect, it } from "@jest/globals";
import {
  buildModelMessagesForChatRequest,
  convertIncomingToModelMessages,
  getLatestIncomingUserMessage,
} from "@/lib/chat/chat-request-messages";

describe("chat request messages", () => {
  it("keeps only the latest user delta when persisted history already exists", () => {
    const historyMessages = [
      { role: "user" as const, content: "Old question" },
      { role: "assistant" as const, content: "Old answer" },
    ];

    const incomingMessages = [
      { role: "user" as const, content: "Old question" },
      { role: "assistant" as const, content: "Old answer" },
      { role: "user" as const, content: "New question" },
    ];

    expect(
      buildModelMessagesForChatRequest({
        historyMessages,
        incomingMessages,
        hasPersistedHistory: true,
      }),
    ).toEqual([
      { role: "user", content: "Old question" },
      { role: "assistant", content: "Old answer" },
      { role: "user", content: "New question" },
    ]);
  });

  it("keeps all incoming messages for a brand new chat", () => {
    expect(
      buildModelMessagesForChatRequest({
        historyMessages: [],
        incomingMessages: [
          { role: "system", content: "System note" },
          { role: "user", content: "First question" },
        ],
        hasPersistedHistory: false,
      }),
    ).toEqual([
      { role: "system", content: "System note" },
      { role: "user", content: "First question" },
    ]);
  });

  it("extracts text from multipart messages", () => {
    expect(
      convertIncomingToModelMessages([
        {
          role: "user",
          parts: [
            { type: "text", text: "Hello" },
            { type: "text", text: " world" },
          ],
        },
      ]),
    ).toEqual([{ role: "user", content: "Hello world" }]);
  });

  it("returns the latest non-empty user message", () => {
    expect(
      getLatestIncomingUserMessage([
        { role: "user", content: "First" },
        { role: "assistant", content: "Reply" },
        { role: "user", content: "  " },
        { role: "user", content: "Last" },
      ]),
    ).toBe("Last");
  });
});
