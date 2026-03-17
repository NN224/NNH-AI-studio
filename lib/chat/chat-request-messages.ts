import type { ModelMessage } from "@ai-sdk/provider-utils";

export interface IncomingChatMessage {
  role: "user" | "assistant" | "system";
  content?: string;
  parts?: Array<{
    type: string;
    text?: string;
  }>;
}

function hasValue(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function extractIncomingMessageText(
  message: IncomingChatMessage,
): string {
  if (Array.isArray(message.parts)) {
    return message.parts
      .filter((part) => part.type === "text" && typeof part.text === "string")
      .map((part) => part.text ?? "")
      .join("");
  }

  return message.content ?? "";
}

export function convertIncomingToModelMessages(
  messages: IncomingChatMessage[],
): ModelMessage[] {
  return messages
    .map((message) => ({
      role: message.role,
      content: extractIncomingMessageText(message),
    }))
    .filter((message) => message.content.trim() !== "");
}

export function getLatestIncomingUserMessage(
  messages: IncomingChatMessage[],
): string | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role !== "user") {
      continue;
    }

    const content = extractIncomingMessageText(message).trim();
    if (content !== "") {
      return content;
    }
  }

  return null;
}

export function buildModelMessagesForChatRequest(params: {
  historyMessages: ModelMessage[];
  incomingMessages: IncomingChatMessage[];
  hasPersistedHistory: boolean;
}): ModelMessage[] {
  const convertedIncoming = convertIncomingToModelMessages(
    params.incomingMessages,
  );

  if (!params.hasPersistedHistory) {
    return convertedIncoming;
  }

  const latestUserMessage = getLatestIncomingUserMessage(
    params.incomingMessages,
  );
  if (!hasValue(latestUserMessage)) {
    return params.historyMessages.filter((message) =>
      typeof message.content === "string"
        ? message.content.trim() !== ""
        : Array.isArray(message.content) && message.content.length > 0,
    );
  }

  return [
    ...params.historyMessages,
    {
      role: "user",
      content: latestUserMessage,
    },
  ];
}
