"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  getChatsAction,
  createChatAction,
  deleteAllChatsAction,
} from "@/app/actions/chat";
import { isErrorCode } from "@/lib/errors";

// ============================================================================
// Types
// ============================================================================

interface Chat {
  id: string;
  title: string;
  updatedAt: Date | string | null;
  metadata?: Record<string, unknown> | null;
}

interface UseChatManagementParams {
  locationId: string;
  tabName: string;
}

interface UseChatManagementReturn {
  currentChatId: string | null;
  chatList: Chat[];
  isLoadingChats: boolean;
  isCreatingChat: boolean;
  isDeleting: boolean;
  selectChat: (chatId: string) => void;
  createNewChat: () => Promise<void>;
  deleteAllChats: () => Promise<void>;
  refreshChatList: () => Promise<void>;
}

// ============================================================================
// Hook
// ============================================================================

/**
 * useChatManagement - Manages chat list and selection
 *
 * Handles loading, creating, selecting, and deleting chats.
 * Filters chats by tab metadata.
 *
 * @example
 * const {
 *   currentChatId,
 *   chatList,
 *   selectChat,
 *   createNewChat
 * } = useChatManagement({ locationId, tabName: "overview" });
 */
export function useChatManagement({
  locationId,
  tabName,
}: UseChatManagementParams): UseChatManagementReturn {
  const router = useRouter();
  const t = useTranslations("overview_page");
  const tErrors = useTranslations("errors");

  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [chatList, setChatList] = useState<Chat[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Use ref to track currentChatId without triggering re-renders
  const currentChatIdRef = useRef<string | null>(null);
  currentChatIdRef.current = currentChatId;

  const getErrorMessage = (error?: string | null) => {
    if (!error) return "";
    return isErrorCode(error) ? tErrors(error) : error;
  };

  // Load chat list
  const loadChatList = useCallback(async () => {
    setIsLoadingChats(true);
    try {
      const chatsResult = await getChatsAction({ locationId, limit: 30 });
      if (chatsResult.success && Array.isArray(chatsResult.data)) {
        // Filter by tab metadata
        const tabChats = chatsResult.data.filter((chat) => {
          const metadata = chat.metadata as { tabName?: string } | null;
          return !metadata?.tabName || metadata.tabName === tabName;
        });

        const mappedChats = tabChats.map((chat) => ({
          id: chat.id,
          title: chat.title,
          updatedAt: chat.updatedAt ?? chat.createdAt ?? null,
          metadata:
            chat.metadata && typeof chat.metadata === "object"
              ? (chat.metadata as Record<string, unknown>)
              : null,
        }));

        setChatList(mappedChats);

        // Auto-select first chat if none selected
        if (!currentChatIdRef.current && mappedChats.length > 0) {
          setCurrentChatId(mappedChats[0].id);
        }
      } else {
        setChatList([]);
      }
    } catch (error) {
      console.error("[Chat] Failed to load chat list:", error);
      setChatList([]);
    } finally {
      setIsLoadingChats(false);
    }
  }, [locationId, tabName]);

  // Select chat
  const selectChat = useCallback((chatId: string) => {
    setCurrentChatId(chatId);
  }, []);

  // Create new chat
  const createNewChat = useCallback(async () => {
    setIsCreatingChat(true);
    try {
      const result = await createChatAction({
        locationId,
        title: t("new_chat"),
        metadata: { tabName },
      });

      if (result.success && result.data) {
        const newChat = {
          id: result.data.id,
          title: result.data.title,
          updatedAt: result.data.createdAt ?? null,
          metadata: { tabName },
        };

        setChatList((prev) => [newChat, ...prev]);
        setCurrentChatId(newChat.id);

        toast.success(t("chat_created"));
      } else {
        toast.error(getErrorMessage(result.error) || t("failed_create_chat"));
      }
    } catch (error) {
      console.error("[Chat] Failed to create chat:", error);
      toast.error(t("failed_create_chat"));
    } finally {
      setIsCreatingChat(false);
    }
  }, [locationId, tabName, t, getErrorMessage]);

  // Delete all chats
  const deleteAllChats = useCallback(async () => {
    setIsDeleting(true);
    try {
      const result = await deleteAllChatsAction({
        locationId,
        tabName,
      });

      if (result.success) {
        setChatList([]);
        setCurrentChatId(null);
        toast.success(t("chats_deleted"));
        router.refresh();
      } else {
        toast.error(getErrorMessage(result.error) || t("failed_delete_chats"));
      }
    } catch (error) {
      console.error("[Chat] Failed to delete chats:", error);
      toast.error(t("failed_delete_chats"));
    } finally {
      setIsDeleting(false);
    }
  }, [locationId, tabName, router, t, getErrorMessage]);

  // Refresh chat list
  const refreshChatList = useCallback(async () => {
    await loadChatList();
  }, [loadChatList]);

  // DO NOT load on mount - lazy load only when sidebar is opened
  // This saves 1 database query on page load

  return {
    currentChatId,
    chatList,
    isLoadingChats,
    isCreatingChat,
    isDeleting,
    selectChat,
    createNewChat,
    deleteAllChats,
    refreshChatList,
  };
}
