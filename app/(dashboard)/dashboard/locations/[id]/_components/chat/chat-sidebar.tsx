"use client";

import { useState, useEffect, useRef } from "react";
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

import type { Chat } from "../../_hooks/use-chat-management";
import { logError } from "@/lib/logger/newrelic";

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

// ============================================================================
// Types
// ============================================================================

export interface ChatSidebarProps {
  /**
   * Currently active chat ID
   * Used for highlighting in the list
   */
  currentChatId: string | null;

  /**
   * List of available chats
   */
  chatList: Chat[];

  /**
   * Whether chat list is loading
   */
  isLoadingChats: boolean;

  /**
   * Callback when user selects a chat
   * @param chatId - The selected chat ID
   */
  onChatSelect: (chatId: string) => void;

  /**
   * Callback when user creates new chat
   */
  onNewChat: () => void;

  /**
   * Callback when user deletes all chats
   */
  onDeleteAll: () => Promise<void>;

  /**
   * Callback to refresh chat list (lazy load on mount)
   */
  onRefresh: () => Promise<void>;

  /**
   * Whether delete operation is in progress
   */
  isDeleting?: boolean;

  /**
   * Optional className for styling
   */
  className?: string;
}

// ============================================================================
// Helper Components
// ============================================================================

/**
 * ChatList - Renders the list of chats with loading and empty states
 */
function ChatList({
  isLoadingChats,
  chatList,
  currentChatId,
  onChatSelect,
  getChatTitle,
  t,
}: {
  isLoadingChats: boolean;
  chatList: Chat[];
  currentChatId: string | null;
  onChatSelect: (id: string) => void;
  getChatTitle: (chat: Chat) => string;
  t: ReturnType<typeof useTranslations>;
}): React.JSX.Element {
  if (isLoadingChats) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (chatList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <MessageSquare className="size-8 text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">{t("no_chats_yet")}</p>
        <p className="text-xs text-muted-foreground mt-1">
          {t("start_conversation")}
        </p>
      </div>
    );
  }

  return (
    <div className="p-2 space-y-1">
      {chatList.map((chat) => (
        <button
          key={chat.id}
          type="button"
          onClick={() => onChatSelect(chat.id)}
          className={cn(
            "w-full text-left px-3 py-2 rounded-lg text-sm transition-colors",
            "hover:bg-accent hover:text-accent-foreground",
            currentChatId === chat.id
              ? "bg-brand/10 text-brand border-brand/30 shadow-lg shadow-brand/5"
              : "border-transparent text-zinc-400 hover:bg-white/5 hover:text-white",
          )}
        >
          <div className="font-medium truncate">{getChatTitle(chat)}</div>
          {chat.updatedAt !== null && chat.updatedAt !== undefined && (
            <div className="text-xs text-muted-foreground mt-1">
              {new Date(chat.updatedAt).toLocaleDateString()}
            </div>
          )}
        </button>
      ))}
    </div>
  );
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
 *   currentChatId={chatId}
 *   chatList={chats}
 *   isLoadingChats={loading}
 *   onChatSelect={(id) => loadChatHistory(id)}
 *   onNewChat={() => createNewChat()}
 *   onDeleteAll={deleteAllChats}
 * />
 */
export function ChatSidebar({
  currentChatId,
  chatList,
  isLoadingChats,
  onChatSelect,
  onNewChat,
  onDeleteAll,
  onRefresh,
  isDeleting = false,
  className,
}: ChatSidebarProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const tTabs = useTranslations("location_layout");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isLocalDeleting, setIsLocalDeleting] = useState(false);

  const TAB_LABEL_KEYS: Record<string, string> = {
    overview: "tab_overview",
    reviews: "tab_reviews",
    posts: "tab_posts",
    insights: "tab_insights",
    profile: "tab_profile",
    media: "tab_media",
    attributes: "tab_attributes",
    settings: "tab_settings",
  };

  const getChatTitle = (chat: Chat): string => {
    const metadata = chat.metadata as { tabName?: string } | null;
    const tabName = metadata?.tabName ?? "";
    const hasTabName = hasValue(tabName);
    const labelKey = hasTabName ? TAB_LABEL_KEYS[tabName] : undefined;
    const chatTitle = chat.title ?? "";
    const normalizedTitle = chatTitle.trim().toLowerCase();
    const normalizedTab = hasTabName ? tabName.trim().toLowerCase() : "";
    const isTabTitle =
      hasTabName &&
      (normalizedTitle === normalizedTab ||
        normalizedTitle === `${normalizedTab} chat`);

    if (labelKey !== undefined && isTabTitle) {
      return tTabs(labelKey);
    }
    return hasValue(chatTitle) ? chatTitle : t("new_chat");
  };

  // Store onRefresh in a ref to avoid dependency issues
  const onRefreshRef = useRef(onRefresh);

  // Update ref when onRefresh changes
  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  // Lazy load chat list on mount only
  useEffect(() => {
    const loadChatList = async (): Promise<void> => {
      try {
        await onRefreshRef.current();
      } catch (error) {
        logError("[ChatSidebar] Failed to load chat list:", error);
        // Error is logged, loading states handled by parent component
      }
    };

    void loadChatList();
  }, []);

  const handleDeleteAll = async (): Promise<void> => {
    setIsLocalDeleting(true);
    try {
      await onDeleteAll();
      setDeleteDialogOpen(false);
    } catch (error) {
      logError("Failed to delete chats:", error);
      // Keep dialog open on error so user can retry
    } finally {
      setIsLocalDeleting(false);
    }
  };

  return (
    <div
      className={cn(
        "flex flex-col border-b border-white/5 bg-zinc-950/20 backdrop-blur-md",
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/5 bg-white/5">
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
            <AlertDialog
              open={deleteDialogOpen}
              onOpenChange={setDeleteDialogOpen}
            >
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
                  <AlertDialogTitle>
                    {t("delete_all_chats_title")}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("delete_all_chats_confirm")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isLocalDeleting}>
                    {t("cancel")}
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      void handleDeleteAll();
                    }}
                    disabled={isLocalDeleting || isDeleting}
                  >
                    {isLocalDeleting || isDeleting ? (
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
        <ChatList
          isLoadingChats={isLoadingChats}
          chatList={chatList}
          currentChatId={currentChatId}
          onChatSelect={onChatSelect}
          getChatTitle={getChatTitle}
          t={t}
        />
      </ScrollArea>
    </div>
  );
}
