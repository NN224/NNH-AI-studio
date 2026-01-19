# Overview Tab Refactoring - Implementation Examples

This document provides copy-paste ready implementation examples for the refactored Overview tab components.

---

## Table of Contents

1. [ChatSidebar Component](#chatsidebar-component)
2. [ChatInterface Component](#chatinterface-component)
3. [ChatHeader Component](#chatheader-component)
4. [useChatManagement Hook](#usechatmanagement-hook)
5. [Refactored OverviewClient](#refactored-overviewclient)

---

## ChatSidebar Component

### File: `app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-sidebar.tsx`

```typescript
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Loader2, Plus, Trash2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { useChatManagement } from "../_hooks/use-chat-management";

// ============================================================================
// Types
// ============================================================================

export interface ChatSidebarProps {
  /**
   * Location ID for filtering chats
   */
  locationId: string;

  /**
   * Tab name for metadata filtering
   * @example "overview" | "insights" | "reviews"
   */
  tabName: string;

  /**
   * Currently active chat ID
   * Used for highlighting in the list
   */
  currentChatId: string | null;

  /**
   * Callback when user selects a chat
   * @param chatId - The selected chat ID
   */
  onChatSelect: (chatId: string) => void;

  /**
   * Callback when user creates new chat
   * Parent component handles the creation logic
   */
  onNewChat: () => void;

  /**
   * Optional className for styling
   */
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

/**
 * ChatSidebar - Desktop-only chat history sidebar
 *
 * Displays list of chat conversations, allows selection, creation, and deletion.
 * Hidden on mobile (chat controls shown in ChatHeader instead).
 *
 * @example
 * <ChatSidebar
 *   locationId={location.id}
 *   tabName="overview"
 *   currentChatId={chatId}
 *   onChatSelect={(id) => loadChatHistory(id)}
 *   onNewChat={() => createNewChat()}
 * />
 */
export function ChatSidebar({
  locationId,
  tabName,
  currentChatId,
  onChatSelect,
  onNewChat,
  className,
}: ChatSidebarProps) {
  const t = useTranslations("overview_page");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const {
    chatList,
    isLoadingChats,
    deleteAllChats,
    isDeleting,
  } = useChatManagement({ locationId, tabName });

  const handleDeleteAll = async () => {
    setDeleteDialogOpen(false);
    await deleteAllChats();
  };

  return (
    <div className={cn("flex flex-col border-b border-border", className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="text-sm font-semibold">{t("chat_history")}</h3>

        <div className="flex items-center gap-2">
          {/* New Chat Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onNewChat}
            className="h-8 w-8 p-0"
            title={t("new_chat")}
          >
            <Plus className="size-4" />
          </Button>

          {/* Delete All Button */}
          {chatList.length > 0 && (
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                  title={t("delete_all_chats")}
                >
                  <Trash2 className="size-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("delete_all_chats_title")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("delete_all_chats_confirm")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteAll}
                    disabled={isDeleting}
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="size-4 mr-2 animate-spin" />
                        {t("deleting")}
                      </>
                    ) : (
                      t("confirm")
                    )}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Chat List */}
      <ScrollArea className="flex-1 max-h-64">
        {isLoadingChats ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : chatList.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <MessageSquare className="size-8 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">
              {t("no_chats_yet")}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {t("start_conversation")}
            </p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {chatList.map((chat) => (
              <button
                key={chat.id}
                onClick={() => onChatSelect(chat.id)}
                className={cn(
                  "w-full text-left px-3 py-2 rounded-lg text-sm transition-colors",
                  "hover:bg-accent hover:text-accent-foreground",
                  currentChatId === chat.id &&
                    "bg-brand/10 text-brand border border-brand/20"
                )}
              >
                <div className="font-medium truncate">{chat.title}</div>
                {chat.updatedAt && (
                  <div className="text-xs text-muted-foreground mt-1">
                    {new Date(chat.updatedAt).toLocaleDateString()}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
```

---

## ChatInterface Component

### File: `app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-interface.tsx`

```typescript
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Send, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ChatLoading } from "@/components/agent/chat-loading";
import { EmptyChatState } from "@/components/agent/empty-chat-state";
import { ChatMessages } from "./chat-messages";
import { ChatHeader } from "./chat-header";
import { toast } from "sonner";
import { useChatManagement } from "../_hooks/use-chat-management";
import { useChatHistory } from "../_hooks/use-chat-history";
import { useUserPlan } from "@/hooks/use-user-plan";

// ============================================================================
// Types
// ============================================================================

export interface ChatInterfaceProps {
  /**
   * Location ID for API calls
   */
  locationId: string;

  /**
   * Location name for display
   */
  locationName: string;

  /**
   * Active tab name for context
   * Used in API requests to provide relevant responses
   */
  activeTab: "overview" | "insights" | "reviews" | "posts" | "profile";

  /**
   * Callback for handling AI-generated reply approvals
   */
  onApproveReply: (reviewId: string, replyText: string) => Promise<void>;

  /**
   * Optional className for layout customization
   */
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

/**
 * ChatInterface - Main chat conversation component
 *
 * Encapsulates all chat logic including message streaming, history management,
 * and persistence. Renders differently on mobile vs desktop:
 * - Desktop: No history controls in header (in sidebar)
 * - Mobile: History dropdown in header
 *
 * @example
 * <ChatInterface
 *   locationId={location.id}
 *   locationName={location.locationName}
 *   activeTab="overview"
 *   onApproveReply={handleApproveReply}
 * />
 */
export function ChatInterface({
  locationId,
  locationName,
  activeTab,
  onApproveReply,
  className,
}: ChatInterfaceProps) {
  const t = useTranslations("overview_page");
  const router = useRouter();
  const { features } = useUserPlan();

  // State
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Chat management
  const {
    currentChatId,
    chatList,
    isLoadingChats,
    selectChat,
    createNewChat,
  } = useChatManagement({ locationId, tabName: activeTab });

  // Chat history
  const {
    isLoadingHistory,
    historyError,
    retryLoad,
  } = useChatHistory({
    chatId: currentChatId,
    locationId,
    tabName: activeTab,
  });

  // Chat transport
  const transport = new DefaultChatTransport({
    api: "/api/chat",
    body: {
      locationId,
      activeTab,
    },
  });

  // Chat hook
  const { messages, sendMessage, setMessages, status } = useChat({
    transport,
    onError: (error) => {
      const errorString = String(error);
      if (
        errorString.includes("AI_NOT_AVAILABLE") ||
        errorString.includes("Upgrade")
      ) {
        toast.error(t("upgrade_required"), {
          action: {
            label: t("upgrade"),
            onClick: () => router.push("/pricing"),
          },
        });
      } else {
        toast.error(t("failed_send_message"));
      }
    },
  });

  const isLoading = status === "streaming" || status === "submitted";
  const isChatEmpty = !isLoadingHistory && messages.length === 0;

  // Handle send
  const handleSend = useCallback(async () => {
    if (!input.trim() || isLoading) return;

    try {
      await sendMessage({
        role: "user",
        parts: [{ type: "text", text: input }],
      });
      setInput("");
      textareaRef.current?.focus();
    } catch (error) {
      console.error("[Chat] Error sending message:", error);
      toast.error(t("failed_send_message"));
    }
  }, [input, isLoading, sendMessage, t]);

  // Handle suggested prompt from EmptyChatState
  const handleSuggestedPrompt = useCallback(
    async (prompt: string) => {
      if (!prompt.trim() || isLoading) return;
      try {
        await sendMessage({
          role: "user",
          parts: [{ type: "text", text: prompt }],
        });
      } catch (error) {
        console.error("[Chat] Error sending suggested prompt:", error);
        toast.error(t("failed_send_message"));
      }
    },
    [isLoading, sendMessage, t]
  );

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void handleSend();
      }
    },
    [handleSend]
  );

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <Card className={cn("flex flex-col min-h-[500px]", className)}>
      {/* Chat Header */}
      <ChatHeader
        locationName={locationName}
        showHistoryControls={false} // Desktop: controls in sidebar
        className="hidden lg:flex"
      />

      {/* Mobile Header with History Controls */}
      <ChatHeader
        locationName={locationName}
        showHistoryControls={true}
        currentChatId={currentChatId}
        chatList={chatList}
        isLoadingChats={isLoadingChats}
        onChatSelect={selectChat}
        onNewChat={createNewChat}
        className="lg:hidden"
      />

      {/* Chat Content */}
      {isLoadingHistory ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-muted-foreground">
            <Loader2 className="size-6 animate-spin text-brand" />
            <span className="text-sm">{t("loading_chat_history")}</span>
          </div>
        </div>
      ) : historyError ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="text-sm text-destructive">{historyError}</span>
            <Button variant="outline" size="sm" onClick={retryLoad}>
              {t("retry")}
            </Button>
          </div>
        </div>
      ) : isChatEmpty ? (
        <EmptyChatState
          locationId={locationId}
          activeTab={activeTab}
          onSuggestedPrompt={handleSuggestedPrompt}
          upgradeRequired={!features.ai}
        />
      ) : (
        <>
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
            <ChatMessages
              messages={messages}
              isLoading={isLoading}
              locationId={locationId}
              onApproveReply={onApproveReply}
            />
            {isLoading && <ChatLoading />}
          </div>

          {/* Input */}
          <div className="p-4 border-t border-border">
            <div className="flex gap-2">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t("chat_placeholder")}
                className="min-h-[60px] resize-none"
                disabled={isLoading}
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="shrink-0"
              >
                {isLoading ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <Send className="size-5" />
                )}
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
```

---

## ChatHeader Component

### File: `app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-header.tsx`

```typescript
"use client";

import { Sparkles, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ============================================================================
// Types
// ============================================================================

interface Chat {
  id: string;
  title: string;
  updatedAt: Date | string | null;
}

export interface ChatHeaderProps {
  /**
   * Location name for display
   */
  locationName: string;

  /**
   * Show history controls (dropdown + new chat button)
   * Desktop: false (controls in sidebar)
   * Mobile: true (controls in header)
   */
  showHistoryControls: boolean;

  /**
   * Currently selected chat ID (for dropdown)
   */
  currentChatId?: string | null;

  /**
   * List of available chats (for dropdown)
   */
  chatList?: Chat[];

  /**
   * Whether chat list is loading
   */
  isLoadingChats?: boolean;

  /**
   * Callback when user selects a chat
   */
  onChatSelect?: (chatId: string) => void;

  /**
   * Callback when user creates new chat
   */
  onNewChat?: () => void;

  /**
   * Optional className for conditional rendering
   */
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

/**
 * ChatHeader - Conditional header for chat interface
 *
 * Renders differently based on viewport:
 * - Desktop: Simple branding, no controls (in sidebar)
 * - Mobile: Branding + history dropdown + new chat button
 *
 * @example
 * // Desktop
 * <ChatHeader
 *   locationName="My Business"
 *   showHistoryControls={false}
 *   className="hidden lg:flex"
 * />
 *
 * // Mobile
 * <ChatHeader
 *   locationName="My Business"
 *   showHistoryControls={true}
 *   currentChatId={chatId}
 *   chatList={chats}
 *   onChatSelect={handleSelect}
 *   onNewChat={handleNew}
 *   className="lg:hidden"
 * />
 */
export function ChatHeader({
  locationName,
  showHistoryControls,
  currentChatId,
  chatList = [],
  isLoadingChats = false,
  onChatSelect,
  onNewChat,
  className,
}: ChatHeaderProps) {
  const t = useTranslations("overview_page");

  return (
    <div
      className={cn(
        "flex items-center justify-between p-4 border-b border-border",
        className
      )}
    >
      {/* Left: Branding */}
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-gradient-to-br from-brand to-orange-600 flex items-center justify-center shadow-lg shadow-brand/20">
          <Sparkles className="size-5 text-white" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">{t("ai_assistant")}</h2>
          <p className="text-xs text-muted-foreground">{locationName}</p>
        </div>
      </div>

      {/* Right: History Controls (Mobile only) */}
      {showHistoryControls && (
        <div className="flex items-center gap-2">
          <Select
            value={currentChatId ?? undefined}
            onValueChange={onChatSelect}
            disabled={isLoadingChats || chatList.length === 0}
          >
            <SelectTrigger className="h-8 w-[180px] text-xs">
              <SelectValue
                placeholder={
                  isLoadingChats ? t("loading_chats") : t("chat_history")
                }
              />
            </SelectTrigger>
            <SelectContent>
              {chatList.map((chat) => (
                <SelectItem key={chat.id} value={chat.id}>
                  {chat.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            className="h-8"
            onClick={onNewChat}
          >
            <Plus className="size-4 mr-1" />
            {t("new")}
          </Button>
        </div>
      )}
    </div>
  );
}
```

---

## useChatManagement Hook

### File: `app/(dashboard)/dashboard/locations/[id]/_hooks/use-chat-management.ts`

```typescript
"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  getChatsAction,
  createChatAction,
  deleteAllChatsAction,
} from "@/app/actions/chat";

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

  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [chatList, setChatList] = useState<Chat[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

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
        if (!currentChatId && mappedChats.length > 0) {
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
  }, [locationId, tabName, currentChatId]);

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
        toast.error(result.error || t("failed_create_chat"));
      }
    } catch (error) {
      console.error("[Chat] Failed to create chat:", error);
      toast.error(t("failed_create_chat"));
    } finally {
      setIsCreatingChat(false);
    }
  }, [locationId, tabName, t]);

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
        toast.error(result.error || t("failed_delete_chats"));
      }
    } catch (error) {
      console.error("[Chat] Failed to delete chats:", error);
      toast.error(t("failed_delete_chats"));
    } finally {
      setIsDeleting(false);
    }
  }, [locationId, tabName, router, t]);

  // Refresh chat list
  const refreshChatList = useCallback(async () => {
    await loadChatList();
  }, [loadChatList]);

  // Load on mount
  useEffect(() => {
    void loadChatList();
  }, [loadChatList]);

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
```

---

## Refactored OverviewClient

### File: `app/(dashboard)/dashboard/locations/[id]/overview-client.tsx` (Refactored)

```typescript
"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { toast } from "sonner";

// Overview Components
import {
  DailyBriefCard,
  ActionItems,
  EmptyStateOnboarding,
  AILearningIndicator,
  NotificationSettings,
  OverviewErrorBoundary,
  TonightsBrief,
  ProfileHealthScore,
  QuickActions,
} from "@/components/dashboard/overview";

// Chat Components
import { ChatInterface } from "./_components/chat/chat-interface";
import { ChatSidebar } from "./_components/chat/chat-sidebar";

// Actions
import {
  approveReviewDraft,
  rejectReviewDraft,
  updateReviewDraft,
  approveSuggestedPost,
  rejectSuggestedPost,
} from "@/app/actions/overview";
import { triggerDailyBrief } from "@/app/actions/daily-brief";
import { postReply } from "@/app/actions/reviews";

// Types
import type { LocationDetail } from "@/app/data/locations";
import type { DailyBriefData, AiLearningStats } from "@/app/data/overview";
import { PendingApprovalsBanner } from "@/components/agent/pending-approvals-banner";
import { useChatManagement } from "./_hooks/use-chat-management";

// ============================================================================
// Types
// ============================================================================

interface LocationOverviewClientProps {
  location: LocationDetail;
  briefData: DailyBriefData | null;
  learningStats: AiLearningStats | null;
}

// ============================================================================
// Main Component
// ============================================================================

/**
 * LocationOverviewClient - Refactored overview page
 *
 * Implements two-column layout with:
 * - Left: Main content (brief, health, chat)
 * - Right: Sidebar (chat history, action items) [Desktop only]
 *
 * Chat functionality extracted to ChatInterface and ChatSidebar components.
 */
export function LocationOverviewClient({
  location,
  briefData,
  learningStats,
}: LocationOverviewClientProps) {
  const t = useTranslations("overview_page");
  const router = useRouter();

  // Chat management (for sidebar)
  const {
    currentChatId,
    selectChat,
    createNewChat,
  } = useChatManagement({
    locationId: location.id,
    tabName: "overview",
  });

  // Check if new user needs onboarding
  const isNewUserNeedingOnboarding =
    briefData !== null &&
    briefData.reviewDrafts.length === 0 &&
    briefData.suggestedPosts.length === 0 &&
    briefData.quickStats.pendingReplies === 0;

  // Refresh callback
  const handleRefresh = () => {
    router.refresh();
  };

  // Handle AI-generated reply approval
  const handleAgentApproveReply = useCallback(
    async (reviewId: string, replyText: string) => {
      const result = await postReply({ reviewId, replyText });
      if (result.success) {
        toast.success(t("reply_posted"));
        router.refresh();
      } else {
        throw new Error(result.error || t("failed_post_reply"));
      }
    },
    [router, t]
  );

  // Show onboarding for new users
  if (isNewUserNeedingOnboarding) {
    return (
      <EmptyStateOnboarding
        locationName={location.locationName}
        onStartAnalysis={async () => {
          const result = await triggerDailyBrief({ locationId: location.id });
          if (result.success) {
            toast.success(t("analysis_complete"));
            setTimeout(() => router.refresh(), 1500);
          } else {
            toast.error(result.error || t("failed_generate"));
          }
        }}
        isAnalyzing={false}
      />
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Two-Column Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Main Content */}
        <div className="flex-1 flex flex-col gap-6 p-4 lg:p-6 overflow-auto">
          {/* Pending Approvals Banner */}
          <PendingApprovalsBanner
            locationId={location.id}
            type="reviews"
            className="shrink-0"
          />

          {/* Daily Brief */}
          {briefData && briefData.reviewDrafts.length > 0 && (
            <DailyBriefCard
              userName={location.locationName?.trim().split(" ")[0] || "there"}
              locationId={location.id}
              drafts={briefData.reviewDrafts}
              posts={[]}
              onRefresh={handleRefresh}
            />
          )}

          {/* Health + Tonight's Brief */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ProfileHealthScore location={location} />
            {briefData && (
              <TonightsBrief
                stats={briefData.quickStats}
                pendingDrafts={briefData.reviewDrafts.length}
                pendingPosts={briefData.suggestedPosts.length}
                locationName={location.locationName}
              />
            )}
          </div>

          {/* Quick Actions */}
          <QuickActions
            locationId={location.id}
            pendingReviewsCount={location.pendingReviewsCount}
          />

          {/* Chat Interface */}
          <ChatInterface
            locationId={location.id}
            locationName={location.locationName}
            activeTab="overview"
            onApproveReply={handleAgentApproveReply}
            className="flex-1"
          />
        </div>

        {/* Right: Sidebar (Desktop only) */}
        <aside className="hidden lg:flex lg:w-96 flex-col border-l overflow-auto">
          {/* Chat Sidebar */}
          <ChatSidebar
            locationId={location.id}
            tabName="overview"
            currentChatId={currentChatId}
            onChatSelect={selectChat}
            onNewChat={createNewChat}
          />

          {/* Action Items */}
          {briefData && (
            <ActionItems
              drafts={briefData.reviewDrafts}
              posts={briefData.suggestedPosts}
              locationId={location.id}
              onRefresh={handleRefresh}
            />
          )}

          {/* AI Learning Indicator */}
          <OverviewErrorBoundary>
            <AILearningIndicator data={learningStats ?? undefined} />
          </OverviewErrorBoundary>

          {/* Notification Settings */}
          <OverviewErrorBoundary>
            <NotificationSettings />
          </OverviewErrorBoundary>
        </aside>
      </div>
    </div>
  );
}
```

---

## Summary

These implementation examples provide:

1. **ChatSidebar**: Desktop-only chat history sidebar with list, new chat, and delete functionality
2. **ChatInterface**: Self-contained chat component with conditional header rendering
3. **ChatHeader**: Responsive header that shows/hides history controls based on viewport
4. **useChatManagement**: Custom hook for chat list management and state
5. **Refactored OverviewClient**: Clean orchestrator component (<400 lines)

### Key Features:

- ✅ Two-column layout (content + sidebar)
- ✅ Desktop: Chat controls in sidebar
- ✅ Mobile: Chat controls in header
- ✅ Proper component abstraction
- ✅ Type-safe prop contracts
- ✅ Reusable across tabs

### Migration Path:

1. Create `_components/chat/` directory
2. Implement components in order: ChatSidebar → ChatHeader → ChatInterface
3. Create custom hooks in `_hooks/`
4. Refactor `overview-client.tsx` to use new components
5. Test mobile and desktop layouts
6. Remove old inline chat code

**Estimated time:** 2-3 weeks for full implementation and testing.
