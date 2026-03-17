const PLACEHOLDER_CHAT_TITLES = new Set([
  "new chat",
  "new_chat",
  "محادثة جديدة",
  "دردشة جديدة",
]);

export function generateChatTitle(firstMessage: string): string {
  const cleaned = firstMessage.replace(/\s+/g, " ").trim().slice(0, 50);
  if (cleaned.length <= 40) return cleaned.length > 0 ? cleaned : "New Chat";
  const truncated = cleaned.slice(0, 40);
  const lastSpace = truncated.lastIndexOf(" ");
  return (lastSpace > 20 ? truncated.slice(0, lastSpace) : truncated) + "...";
}

export function shouldAutotitleChat(
  title: string | null | undefined,
  activeTab?: string,
): boolean {
  const normalizedTitle = title?.trim().toLowerCase() ?? "";

  if (normalizedTitle === "") {
    return true;
  }

  if (PLACEHOLDER_CHAT_TITLES.has(normalizedTitle)) {
    return true;
  }

  const normalizedTab = activeTab?.trim().toLowerCase() ?? "";
  if (normalizedTab === "") {
    return false;
  }

  return (
    normalizedTitle === normalizedTab ||
    normalizedTitle === `${normalizedTab} chat`
  );
}
