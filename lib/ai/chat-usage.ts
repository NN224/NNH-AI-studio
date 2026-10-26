// lib/ai/chat-usage.ts
// When a chat turn counts against the monthly message quota.

/** Only a turn that produced an answer (text or a tool call) costs a message; a failed call is free. */
export function shouldCountChatMessage(
  finishReason: string | undefined,
  text: string | undefined,
  toolCallCount: number,
): boolean {
  if (finishReason === "error") return false;
  return (text ?? "").trim() !== "" || toolCallCount > 0;
}
