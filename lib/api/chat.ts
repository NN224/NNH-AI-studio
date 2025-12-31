// lib/api/chat.ts
/**
 * API Client for Chat Operations
 * Centralized functions for all chat-related API calls
 */

export interface Chat {
  id: string;
  title: string;
  locationId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  role: "user" | "assistant" | "system";
  content: string;
  toolCalls: unknown | null;
  createdAt: string;
}

export interface ChatHistoryResponse {
  messages: ChatMessage[];
  chatTitle: string;
}

export interface ChatsListResponse {
  chats: Chat[];
}

/**
 * Fetch all chats for the current user
 */
export async function fetchUserChats(): Promise<ChatsListResponse> {
  try {
    const response = await fetch("/api/chat", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch chats");
    }

    return await response.json();
  } catch (error) {
    console.error("[fetchUserChats] Error:", error);
    throw error;
  }
}

/**
 * Fetch chat history (messages) for a specific chat
 */
export async function fetchChatHistory(
  chatId: string
): Promise<ChatHistoryResponse> {
  try {
    const response = await fetch(`/api/chat?chatId=${chatId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch chat history");
    }

    return await response.json();
  } catch (error) {
    console.error("[fetchChatHistory] Error:", error);
    throw error;
  }
}

/**
 * Delete a chat
 */
export async function deleteChat(chatId: string): Promise<void> {
  try {
    const response = await fetch(`/api/chat?chatId=${chatId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to delete chat");
    }
  } catch (error) {
    console.error("[deleteChat] Error:", error);
    throw error;
  }
}
