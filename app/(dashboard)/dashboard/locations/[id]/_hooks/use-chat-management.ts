"use client";

import {
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
  type ComponentProps,
} from "react";
import { useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  getChatsAction,
  createChatAction,
  renameChatAction,
  autoTitleChatAction,
  deleteChatAction,
  deleteAllChatsAction,
  getChatMessagesAction,
} from "@/app/actions/chat";
import { extractPersistedToolInvocations } from "@/lib/chat/persisted-tool-invocations";
import { shouldAutotitleChat } from "@/lib/chat/chat-titles";
import { isErrorCode } from "@/lib/errors";
import { useAIAccess } from "@/hooks/use-ai-access";
import { ToolMessageRenderer } from "../_components/chat/tool-message-renderer";
import { logError } from "@/lib/logger";

const isDefined = <T>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined;

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

// ============================================================================
// Types
// ============================================================================

export type UIMessage = ComponentProps<typeof ToolMessageRenderer>["message"];

/**
 * Database message shape from getChatMessagesAction
 */
interface DBMessage {
  id: string;
  role: string;
  content: string | null;
  toolCalls?: unknown;
}

/**
 * Type-safe mapper from DB message format to UI message format
 * Ensures role is narrowed to 'user' | 'assistant' and content is converted to parts
 * Generates a unique ID if one is not present to satisfy UIMessage requirements
 * Performs runtime validation on role to ensure type safety
 */
function toUIMessage(dbMessage: DBMessage, chatId?: string | null): UIMessage {
  // Runtime validation: ensure role is "user" or "assistant"
  if (dbMessage.role !== "user" && dbMessage.role !== "assistant") {
    throw new Error(
      `Invalid message role: "${dbMessage.role}". Expected "user" or "assistant".`,
    );
  }

  // Ensure id is always a string
  const id: string = hasValue(dbMessage.id)
    ? dbMessage.id
    : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

  const message: UIMessage = {
    id,
    chatId: chatId ?? undefined,
    role: dbMessage.role,
    parts: [
      ...(dbMessage.content !== null && dbMessage.content !== ""
        ? [{ type: "text" as const, text: dbMessage.content }]
        : []),
      ...extractPersistedToolInvocations(dbMessage.toolCalls),
    ],
  };
  return message;
}

export interface Chat {
  id: string;
  title: string | null;
  createdAt: Date;
  updatedAt: Date;
  metadata?: {
    tabName?: string;
    [key: string]: unknown;
  } | null;
}

interface UseChatManagementParams {
  locationId: string;
  tabName: string;
}

interface UseChatManagementReturn {
  // List State
  currentChatId: string | null;
  chatList: Chat[];
  isLoadingChats: boolean;
  isCreatingChat: boolean;
  isDeleting: boolean;

  // Message State
  messages: UIMessage[];
  status: string;
  isLoading: boolean;
  input: string;
  setInput: (val: string) => void;
  isLoadingHistory: boolean;
  historyLoaded: boolean;
  historyError: string | null;
  isChatEmpty: boolean;

  // Actions
  selectChat: (chatId: string) => Promise<void>;
  createNewChat: () => Promise<void>;
  renameChat: (chatId: string, newTitle: string) => Promise<void>;
  deleteChat: (chatId: string) => Promise<void>;
  deleteAllChats: () => Promise<void>;
  refreshChatList: () => Promise<void>;
  handleSend: (customInput?: string) => Promise<void>;
  handleKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  loadChatHistory: (targetChatId?: string | null) => Promise<void>;
  handleSuggestedPrompt: (prompt: string) => Promise<void>;

  // Refs
  scrollRef: React.RefObject<HTMLDivElement | null>;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;

  // AI Access
  showUpgradeDialog: boolean;
  setShowUpgradeDialog: (open: boolean) => void;
  dismissUpgrade: () => void;
}

// ============================================================================
// Hook
// ============================================================================

/**
 * useChatManagement - Manages chat list, selection, streaming, and history.
 *
 * This hook centralizes all chat logic including Vercel AI SDK integration,
 * chat session management, and history loading.
 */
export function useChatManagement({
  locationId,
  tabName,
}: UseChatManagementParams): UseChatManagementReturn {
  const router = useRouter();
  const t = useTranslations("overview_page");
  const tErrors = useTranslations("errors");

  // --- List State ---
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [chatList, setChatList] = useState<Chat[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // --- Message State ---
  const [input, setInput] = useState("");
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // --- Refs ---
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const currentChatIdRef = useRef<string | null>(null);
  const loadRequestIdRef = useRef<number>(0);
  const isUserNearBottomRef = useRef<boolean>(true);

  useEffect(() => {
    currentChatIdRef.current = currentChatId;
  }, [currentChatId]);

  // AI Access hook for unified error handling
  const {
    showUpgradeDialog,
    setShowUpgradeDialog,
    handleAIError,
    dismissUpgrade,
  } = useAIAccess();

  const getErrorMessage = useCallback(
    (error?: string | null): string => {
      if (!hasValue(error)) return "";
      return isErrorCode(error) ? tErrors(error) : error;
    },
    [tErrors],
  );

  // --- Chat Transport ---
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          locationId,
          activeTab: tabName,
        },
        prepareSendMessagesRequest: ({
          body,
          messages: transportMessages,
        }): { body: Record<string, unknown> } => ({
          body: {
            ...body,
            chatId: currentChatIdRef.current ?? undefined,
            messages: transportMessages ?? [],
          },
        }),
      }),
    [locationId, tabName],
  );

  // --- AI SDK Chat Hook ---
  const { messages, sendMessage, setMessages, status } = useChat({
    transport: transport as InstanceType<typeof DefaultChatTransport>,
    onError: (error: Error) => {
      if (!handleAIError(error)) {
        toast.error(t("failed_send_message"));
      }
    },
  });

  const isLoading = status === "streaming" || status === "submitted";
  const isChatEmpty = !isLoadingHistory && messages.length === 0;

  const upsertChatListEntry = useCallback(
    (chat: {
      id: string;
      title: string | null;
      createdAt?: Date | string | null;
      updatedAt?: Date | string | null;
      metadata?: Record<string, unknown> | null;
    }): void => {
      const createdAt =
        chat.createdAt instanceof Date
          ? chat.createdAt
          : hasValue(chat.createdAt)
            ? new Date(chat.createdAt)
            : new Date();
      const updatedAt =
        chat.updatedAt instanceof Date
          ? chat.updatedAt
          : hasValue(chat.updatedAt)
            ? new Date(chat.updatedAt)
            : createdAt;
      const nextChat: Chat = {
        id: chat.id,
        title: chat.title,
        createdAt,
        updatedAt,
        metadata:
          chat.metadata !== null &&
          chat.metadata !== undefined &&
          typeof chat.metadata === "object"
            ? chat.metadata
            : { tabName },
      };

      setChatList((prev) =>
        [
          nextChat,
          ...prev.filter((existingChat) => existingChat.id !== chat.id),
        ].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()),
      );
    },
    [tabName],
  );

  // --- History Loading ---
  const loadChatHistory = useCallback(
    async (targetChatId?: string | null): Promise<void> => {
      const thisRequestId = ++loadRequestIdRef.current;
      setIsLoadingHistory(true);
      setHistoryError(null);

      try {
        const activeChatId = targetChatId ?? currentChatIdRef.current;

        // If no chat selected/created yet, do not query or create a chat row
        if (!hasValue(activeChatId)) {
          if (thisRequestId === loadRequestIdRef.current) {
            setMessages([]);
            setIsLoadingHistory(false);
            setHistoryLoaded(true);
          }
          return;
        }

        const messagesResult = await getChatMessagesAction({
          chatId: activeChatId,
        });

        if (thisRequestId !== loadRequestIdRef.current) return;

        const rawMessages = Array.isArray(messagesResult?.data)
          ? messagesResult.data
          : [];
        const uiMessages = rawMessages
          .filter((m) => m.role === "user" || m.role === "assistant")
          .map((m) => toUIMessage(m, activeChatId)) as Parameters<
          typeof setMessages
        >[0];
        setMessages(uiMessages);
      } catch (error) {
        if (thisRequestId === loadRequestIdRef.current) {
          logError("[Chat] Failed to load history:", error);
          setHistoryError(t("failed_load_chat_history"));
        }
      } finally {
        if (thisRequestId === loadRequestIdRef.current) {
          setIsLoadingHistory(false);
          setHistoryLoaded(true);
        }
      }
    },
    [setMessages, t],
  );

  const ensureChatId = useCallback(async (): Promise<string | null> => {
    if (hasValue(currentChatIdRef.current)) return currentChatIdRef.current;

    try {
      const chatResult = await createChatAction({
        locationId,
        title: t("new_chat"),
        metadata: { tabName },
      });
      const createdChat =
        chatResult.success && isDefined(chatResult.data)
          ? chatResult.data
          : null;
      if (createdChat !== null) {
        currentChatIdRef.current = createdChat.id;
        setCurrentChatId(createdChat.id);
        upsertChatListEntry({
          ...createdChat,
          metadata: { tabName },
        });
        return createdChat.id;
      }
    } catch (error) {
      logError("[Chat] Failed to ensure chat:", error);
    }
    return null;
  }, [locationId, tabName, upsertChatListEntry, t]);

  // --- Actions ---

  const loadChatList = useCallback(async (): Promise<void> => {
    setIsLoadingChats(true);
    try {
      const chatsResult = await getChatsAction({ locationId, limit: 30 });
      if (chatsResult.success && Array.isArray(chatsResult.data)) {
        const tabChats = chatsResult.data.filter((chat) => {
          const metadata = chat.metadata as { tabName?: string } | null;
          const metadataTab = metadata?.tabName ?? "";
          return !hasValue(metadataTab) || metadataTab === tabName;
        });

        const getUpdatedAt = (
          updatedAt: Date | null,
          createdAt: Date | null,
        ): Date => {
          if (updatedAt !== null) {
            return updatedAt;
          }
          if (createdAt !== null) {
            return createdAt;
          }
          return new Date();
        };

        const mappedChats: Chat[] = tabChats.map((chat) => ({
          id: chat.id,
          title: chat.title,
          createdAt: chat.createdAt ?? new Date(),
          updatedAt: getUpdatedAt(chat.updatedAt, chat.createdAt),
          metadata:
            chat.metadata !== null &&
            chat.metadata !== undefined &&
            typeof chat.metadata === "object"
              ? (chat.metadata as Record<string, unknown>)
              : null,
        }));

        setChatList(mappedChats);

        // Keep reopening the last chat with messages when the tab opens
        if (!hasValue(currentChatIdRef.current) && mappedChats.length > 0) {
          currentChatIdRef.current = mappedChats[0].id;
          setCurrentChatId(mappedChats[0].id);
        }
      } else {
        setChatList([]);
      }
    } catch (error) {
      logError("[Chat] Failed to load chat list:", error);
      setChatList([]);
    } finally {
      setIsLoadingChats(false);
    }
  }, [locationId, tabName]);

  useEffect(() => {
    void loadChatList();
  }, [loadChatList]);

  useEffect(() => {
    if (!historyLoaded && hasValue(currentChatId) && !isLoadingHistory) {
      void loadChatHistory(currentChatId);
    }
  }, [currentChatId, historyLoaded, isLoadingHistory, loadChatHistory]);

  const selectChat = useCallback(
    async (chatId: string): Promise<void> => {
      if (isLoading) return;
      if (!hasValue(chatId) || chatId === currentChatIdRef.current) return;
      currentChatIdRef.current = chatId;
      setCurrentChatId(chatId);
      setMessages([]);
      setHistoryLoaded(false);
      await loadChatHistory(chatId);
    },
    [isLoading, loadChatHistory, setMessages],
  );

  const createNewChat = useCallback(async (): Promise<void> => {
    if (isLoading) return;
    setIsCreatingChat(true);
    try {
      // Flow update: Do not insert empty row in database immediately.
      // Reset view to fresh chat state. Chat row created on first sent message.
      currentChatIdRef.current = null;
      setCurrentChatId(null);
      setMessages([]);
      setHistoryError(null);
      setHistoryLoaded(true);
    } finally {
      setIsCreatingChat(false);
    }
  }, [isLoading, setMessages]);

  const renameChat = useCallback(
    async (chatId: string, newTitle: string): Promise<void> => {
      if (!hasValue(chatId) || !hasValue(newTitle)) return;
      try {
        const result = await renameChatAction({
          chatId,
          title: newTitle.slice(0, 80),
        });
        const renamed = result.success ? result.data : undefined;
        if (isDefined(renamed)) {
          setChatList((prev) =>
            prev.map((c) =>
              c.id === chatId ? { ...c, title: renamed.title } : c,
            ),
          );
          toast.success(t("chat_renamed"));
        } else {
          toast.error(t("failed_rename_chat"));
        }
      } catch (error) {
        logError("[Chat] Failed to rename chat:", error);
        toast.error(t("failed_rename_chat"));
      }
    },
    [t],
  );

  const deleteChat = useCallback(
    async (chatId: string): Promise<void> => {
      if (!hasValue(chatId)) return;
      setIsDeleting(true);
      try {
        const result = await deleteChatAction({ chatId });
        if (result.success) {
          const nextList = chatList.filter((c) => c.id !== chatId);
          setChatList(nextList);
          if (currentChatIdRef.current === chatId) {
            const nextChat = nextList[0] ?? null;
            currentChatIdRef.current = nextChat ? nextChat.id : null;
            setCurrentChatId(nextChat ? nextChat.id : null);
            setMessages([]);
            setHistoryLoaded(false);
            if (nextChat) {
              await loadChatHistory(nextChat.id);
            } else {
              setHistoryLoaded(true);
            }
          }
          toast.success(t("chat_deleted"));
        } else {
          toast.error(t("failed_delete_chat"));
        }
      } catch (error) {
        logError("[Chat] Failed to delete chat:", error);
        toast.error(t("failed_delete_chat"));
      } finally {
        setIsDeleting(false);
      }
    },
    [chatList, loadChatHistory, setMessages, t],
  );

  const deleteAllChats = useCallback(async (): Promise<void> => {
    if (isLoading) return;
    setIsDeleting(true);
    try {
      const result = await deleteAllChatsAction({
        locationId,
        tabName,
      });

      if (result.success) {
        setChatList([]);
        currentChatIdRef.current = null;
        setCurrentChatId(null);
        setMessages([]);
        setHistoryError(null);
        setHistoryLoaded(true);
        toast.success(t("chats_deleted"));
        router.refresh();
      } else {
        const errorMessage = getErrorMessage(result.error);
        toast.error(
          hasValue(errorMessage) ? errorMessage : t("failed_delete_chats"),
        );
      }
    } catch (error) {
      logError("[Chat] Failed to delete chats:", error);
      toast.error(t("failed_delete_chats"));
    } finally {
      setIsDeleting(false);
    }
  }, [isLoading, locationId, tabName, router, t, getErrorMessage, setMessages]);

  const refreshChatList = useCallback(async (): Promise<void> => {
    await loadChatList();
  }, [loadChatList]);

  const handleSend = useCallback(
    async (customInput?: string): Promise<void> => {
      const customInputValue = customInput ?? "";
      const trimmedCustomInput = customInputValue.trim();
      const messageToSend = hasValue(trimmedCustomInput)
        ? trimmedCustomInput
        : input.trim();
      if (!hasValue(messageToSend) || isLoading) return;

      const ensuredChatId = await ensureChatId();
      if (!hasValue(ensuredChatId)) {
        toast.error(t("failed_load_chat_history"));
        return;
      }

      if (!historyLoaded && messages.length === 0) {
        await loadChatHistory(ensuredChatId);
      }

      const userMessage = messageToSend;
      if (customInput === undefined) setInput("");
      textareaRef.current?.focus();

      try {
        await sendMessage({
          role: "user",
          parts: [{ type: "text", text: userMessage }],
        });

        // Set title to first ~48 characters if still default
        const chatEntry = chatList.find((c) => c.id === ensuredChatId);
        if (
          messages.length === 0 ||
          !chatEntry ||
          shouldAutotitleChat(chatEntry.title, tabName)
        ) {
          const autoTitleResult = await autoTitleChatAction({
            chatId: ensuredChatId,
            message: userMessage,
          });
          if (
            autoTitleResult.success &&
            autoTitleResult.data?.updated &&
            autoTitleResult.data.title
          ) {
            const newTitle = autoTitleResult.data.title;
            setChatList((prev) =>
              prev.map((c) =>
                c.id === ensuredChatId ? { ...c, title: newTitle } : c,
              ),
            );
          }
        }

        await loadChatList();
      } catch (error) {
        logError("[Chat] Unexpected error:", error);
        toast.error(t("failed_send_message"));
      }
    },
    [
      input,
      isLoading,
      sendMessage,
      t,
      historyLoaded,
      messages.length,
      loadChatHistory,
      ensureChatId,
      chatList,
      tabName,
      loadChatList,
    ],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void handleSend();
      }
    },
    [handleSend],
  );

  const handleSuggestedPrompt = useCallback(
    async (prompt: string): Promise<void> => {
      const trimmedPrompt = prompt.trim();
      if (trimmedPrompt === "" || isLoading) return;

      const ensuredChatId = await ensureChatId();
      if (!hasValue(ensuredChatId)) {
        toast.error(t("failed_load_chat_history"));
        return;
      }

      if (!historyLoaded && messages.length === 0) {
        await loadChatHistory(ensuredChatId);
      }

      try {
        await sendMessage({
          role: "user",
          parts: [{ type: "text", text: trimmedPrompt }],
        });

        // Set title to first ~48 characters if still default
        const chatEntry = chatList.find((c) => c.id === ensuredChatId);
        if (
          messages.length === 0 ||
          !chatEntry ||
          shouldAutotitleChat(chatEntry.title, tabName)
        ) {
          const autoTitleResult = await autoTitleChatAction({
            chatId: ensuredChatId,
            message: trimmedPrompt,
          });
          if (
            autoTitleResult.success &&
            autoTitleResult.data?.updated &&
            autoTitleResult.data.title
          ) {
            const newTitle = autoTitleResult.data.title;
            setChatList((prev) =>
              prev.map((c) =>
                c.id === ensuredChatId ? { ...c, title: newTitle } : c,
              ),
            );
          }
        }

        await loadChatList();
      } catch (error) {
        logError("[Chat] Error sending suggested prompt:", error);
        toast.error(t("failed_send_message"));
      }
    },
    [
      isLoading,
      sendMessage,
      t,
      historyLoaded,
      messages.length,
      loadChatHistory,
      ensureChatId,
      chatList,
      tabName,
      loadChatList,
    ],
  );

  // Track if user is near bottom of scroll area
  useEffect(() => {
    const scrollElement = scrollRef.current;
    if (scrollElement === null) return;

    const handleScroll = (): void => {
      const { scrollHeight, scrollTop, clientHeight } = scrollElement;
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
      const threshold = 100;

      isUserNearBottomRef.current = distanceFromBottom < threshold;
    };

    scrollElement.addEventListener("scroll", handleScroll);
    return (): void => {
      scrollElement.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Auto-scroll to bottom only when user is near the bottom
  useEffect(() => {
    const scrollElement = scrollRef.current;
    if (scrollElement !== null && isUserNearBottomRef.current) {
      scrollElement.scrollTop = scrollElement.scrollHeight;
    }
  }, [messages]);

  return {
    currentChatId,
    chatList,
    isLoadingChats,
    isCreatingChat,
    isDeleting,
    messages: messages as UIMessage[],
    status,
    isLoading,
    input,
    setInput,
    isLoadingHistory,
    historyLoaded,
    historyError,
    isChatEmpty,
    selectChat,
    createNewChat,
    renameChat,
    deleteChat,
    deleteAllChats,
    refreshChatList,
    handleSend,
    handleKeyDown,
    loadChatHistory,
    handleSuggestedPrompt,
    scrollRef,
    textareaRef,
    showUpgradeDialog,
    setShowUpgradeDialog,
    dismissUpgrade,
  };
}
