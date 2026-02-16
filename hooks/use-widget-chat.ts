"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useChat, type UIMessage } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useLocale } from "next-intl";
import {
  submitHandoffRequestAction,
  getConversationSummaryAction,
} from "@/app/actions/public-chat";

// ==================== TYPES ====================

export interface WidgetMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export interface UseWidgetChatOptions {
  locale?: "en" | "ar";
  onError?: (error: Error) => void;
}

export interface UseWidgetChatReturn {
  messages: WidgetMessage[];
  input: string;
  setInput: (input: string) => void;
  isLoading: boolean;
  error: Error | null;
  sendMessage: (content: string) => Promise<void>;
  sessionId: string;
  clearMessages: () => void;
  locale: "en" | "ar";
  // Contact options (WhatsApp / Form)
  showContactOptions: boolean;
  openContactOptions: () => void;
  closeContactOptions: () => void;
  openWhatsApp: () => void;
  // Handoff form
  isHandoffOpen: boolean;
  openHandoff: () => void;
  closeHandoff: () => void;
  submitHandoff: (
    data: HandoffData,
  ) => Promise<{ success: boolean; error?: string }>;
}

export interface HandoffData {
  email: string;
  name?: string;
  message: string;
}

// ==================== CONSTANTS ====================

const SESSION_STORAGE_KEY = "nnh_widget_session_id";

// ==================== HELPER FUNCTIONS ====================

function generateUUID(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getStoredSessionId(): string {
  if (typeof window === "undefined") return "";

  const stored = localStorage.getItem(SESSION_STORAGE_KEY);
  if (stored !== null && stored !== "") return stored;

  const newId = generateUUID();
  localStorage.setItem(SESSION_STORAGE_KEY, newId);
  return newId;
}

/**
 * Helper to extract text content from a UIMessage
 * Handles both 'parts' array format
 */
function getMessageText(message: UIMessage): string {
  if (
    message.parts !== undefined &&
    message.parts !== null &&
    Array.isArray(message.parts) &&
    message.parts.length > 0
  ) {
    const textParts = message.parts
      .filter((part) => part.type === "text")
      .map((part) => {
        const textPart = part as { type: "text"; text: string };
        return textPart.text || "";
      })
      .filter(Boolean)
      .join("");

    if (textParts !== undefined && textParts !== null && textParts !== "") {
      return textParts;
    }
  }

  return "";
}

// ==================== HOOK ====================

export function useWidgetChat(
  options: UseWidgetChatOptions = {},
): UseWidgetChatReturn {
  const { onError } = options;

  // Get locale from next-intl (follows site language)
  const siteLocale = useLocale();
  const locale: "en" | "ar" = siteLocale === "ar" ? "ar" : "en";

  // State - use lazy initializer for sessionId to get it synchronously on client
  const [sessionId, setSessionId] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return getStoredSessionId();
  });
  const [isHandoffOpen, setIsHandoffOpen] = useState(false);
  const [showContactOptions, setShowContactOptions] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [input, setInput] = useState("");

  // Ensure sessionId is set on client (handles SSR hydration)
  useEffect(() => {
    if (!sessionId) {
      setSessionId(getStoredSessionId());
    }
  }, [sessionId]);

  // Memoize transport to recreate when context changes
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat/public",
        body: {
          sessionId,
          locale,
          pageUrl:
            typeof window !== "undefined"
              ? window.location.pathname
              : undefined,
        },
      }),
    [sessionId, locale],
  );

  // Use the AI SDK chat hook
  const {
    messages: aiMessages,
    sendMessage: aiSendMessage,
    setMessages,
    status,
    error: chatError,
  } = useChat({
    transport,
    onError: (err) => {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      onError?.(error);
    },
  });

  // Update error state when chatError changes
  useEffect(() => {
    if (chatError) {
      const error =
        chatError instanceof Error ? chatError : new Error(String(chatError));
      setError(error);
    }
  }, [chatError]);

  // Convert AI SDK messages to our format
  const messages: WidgetMessage[] = useMemo(() => {
    return aiMessages
      .filter(
        (m): m is UIMessage => m.role === "user" || m.role === "assistant",
      )
      .map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: getMessageText(m),
      }))
      .filter((m) => m.content.trim() !== ""); // Filter out empty messages
  }, [aiMessages]);

  // Is loading check
  const isLoading = status === "submitted" || status === "streaming";

  // Send message
  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim()) return;
      if (!sessionId) return; // Session not initialized yet

      setError(null);
      setInput("");

      try {
        // Use the correct format for sendMessage with parts
        await aiSendMessage({
          role: "user",
          parts: [{ type: "text", text: content }],
        });
      } catch (err) {
        const error =
          err instanceof Error ? err : new Error("Failed to send message");
        setError(error);
        onError?.(error);
      }
    },
    [aiSendMessage, onError, sessionId],
  );

  // Clear messages
  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, [setMessages]);

  // Contact options functions
  const openContactOptions = useCallback(() => setShowContactOptions(true), []);
  const closeContactOptions = useCallback(
    () => setShowContactOptions(false),
    [],
  );

  // WhatsApp function - opens WhatsApp with conversation context
  const openWhatsApp = useCallback(() => {
    const envPhone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
    const phoneNumber =
      envPhone !== undefined && envPhone !== null && envPhone !== ""
        ? envPhone
        : "971501234567";

    // Build context message from recent conversation
    const recentMessages = messages.slice(-5);
    const contextLines = recentMessages.map(
      (m) =>
        `${m.role === "user" ? "Customer" : "AI"}: ${m.content.slice(0, 100)}`,
    );

    const prefilledMessage = encodeURIComponent(
      `Hi, I need help with my inquiry.\n\n` +
        `--- Chat Context ---\n${contextLines.join("\n")}\n---`,
    );

    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${prefilledMessage}`;
    window.open(whatsappUrl, "_blank");
    setShowContactOptions(false);
  }, [messages]);

  // Handoff form functions
  const openHandoff = useCallback(() => {
    setShowContactOptions(false);
    setIsHandoffOpen(true);
  }, []);
  const closeHandoff = useCallback(() => setIsHandoffOpen(false), []);

  const submitHandoff = useCallback(
    async (data: HandoffData) => {
      try {
        // Get conversation summary
        const summaryResult = await getConversationSummaryAction({ sessionId });

        const result = await submitHandoffRequestAction({
          sessionId,
          email: data.email,
          name: data.name,
          message: data.message,
          conversationSummary: summaryResult.success
            ? summaryResult.data?.summary
            : undefined,
          unresolvedQuery: summaryResult.success
            ? summaryResult.data?.lastQuery
            : undefined,
        });

        if (result.success) {
          setIsHandoffOpen(false);
          return { success: true };
        }

        return {
          success: false,
          error:
            result.error !== undefined &&
            result.error !== null &&
            result.error !== ""
              ? result.error
              : "Failed to submit request",
        };
      } catch (err) {
        return {
          success: false,
          error:
            err instanceof Error ? err.message : "Failed to submit request",
        };
      }
    },
    [sessionId],
  );

  // Detect handoff triggers in AI responses
  useEffect(() => {
    if (messages.length === 0) return;

    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== "assistant") return;

    const content = lastMessage.content.toLowerCase();
    const handoffTriggers = [
      // Arabic
      "تحويلك",
      "سأقوم بتحويلك",
      "أحولك",
      "فريق الدعم",
      "خدمة العملاء",
      "تواصل معنا",
      "support@",
      // English
      "transfer you",
      "connect you with",
      "support team",
      "human agent",
      "customer service",
      "contact us",
      "speak with someone",
      "our team",
      "email us",
      "reach out",
      "get back to you",
    ];

    const shouldShowOptions = handoffTriggers.some((trigger) =>
      content.includes(trigger.toLowerCase()),
    );

    if (shouldShowOptions && !showContactOptions && !isHandoffOpen) {
      setShowContactOptions(true);
    }
  }, [messages, showContactOptions, isHandoffOpen]);

  return {
    messages,
    input,
    setInput,
    isLoading,
    error,
    sendMessage,
    sessionId,
    clearMessages,
    locale,
    showContactOptions,
    openContactOptions,
    closeContactOptions,
    openWhatsApp,
    isHandoffOpen,
    openHandoff,
    closeHandoff,
    submitHandoff,
  };
}
