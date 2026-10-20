"use client";

import { useState } from "react";
import {
  Sparkles,
  Plus,
  Loader2,
  Pencil,
  Trash2,
  Check,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { renameChatAction, deleteChatAction } from "@/app/actions/chat";
import type { Chat } from "../../_hooks/use-chat-management";

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

// ============================================================================
// Types
// ============================================================================

export interface ChatHeaderProps {
  /**
   * Location name for display
   */
  locationName: string;

  /**
   * Show history controls (dropdown + new chat button)
   * Used for responsive layouts that need in-header chat switching.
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
   * Whether new chat creation is in progress
   */
  isCreatingChat?: boolean;

  /**
   * Whether chat actions should be temporarily locked
   */
  isChatBusy?: boolean;

  /**
   * Callback when user selects a chat
   */
  onChatSelect?: (chatId: string) => void;

  /**
   * Callback when user creates new chat
   */
  onNewChat?: () => void;

  /**
   * Optional callback when user renames current chat
   */
  onRenameChat?: (chatId: string, newTitle: string) => Promise<void>;

  /**
   * Optional callback when user deletes current chat
   */
  onDeleteChat?: (chatId: string) => Promise<void>;

  /**
   * Optional className for conditional rendering
   */
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

export function ChatHeader({
  locationName,
  showHistoryControls,
  currentChatId,
  chatList = [],
  isLoadingChats = false,
  isCreatingChat = false,
  isChatBusy = false,
  onChatSelect,
  onNewChat,
  onRenameChat,
  onDeleteChat,
  className,
}: ChatHeaderProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const tTabs = useTranslations("location_layout");

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeletingChat, setIsDeletingChat] = useState(false);

  const TAB_LABEL_KEYS: Record<string, string> = {
    overview: "tab_overview",
    assistant: "tab_assistant",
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
    return chatTitle;
  };

  const formatShortDate = (date: Date): string => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
      }).format(date);
    } catch {
      return "";
    }
  };

  const currentChat = chatList.find((c) => c.id === currentChatId);

  const handleStartRename = (): void => {
    if (!currentChat) return;
    setEditedTitle(currentChat.title ?? "");
    setIsEditingTitle(true);
  };

  const handleCancelRename = (): void => {
    setIsEditingTitle(false);
    setEditedTitle("");
  };

  const handleSaveRename = async (): Promise<void> => {
    if (!hasValue(currentChatId)) return;
    const trimmed = editedTitle.trim();
    if (!hasValue(trimmed)) return;
    const finalTitle = trimmed.slice(0, 80);

    setIsRenaming(true);
    try {
      if (onRenameChat) {
        await onRenameChat(currentChatId, finalTitle);
      } else {
        const result = await renameChatAction({
          chatId: currentChatId,
          title: finalTitle,
        });
        if (!result.success) {
          throw new Error(result.error);
        }
        // The hook's handler shows its own toast; only the fallback needs one.
        toast.success(t("chat_renamed"));
      }
      setIsEditingTitle(false);
    } catch {
      toast.error(t("failed_rename_chat"));
    } finally {
      setIsRenaming(false);
    }
  };

  const handleDelete = async (): Promise<void> => {
    if (!hasValue(currentChatId) || isDeletingChat) return;

    setIsDeletingChat(true);
    try {
      if (onDeleteChat) {
        await onDeleteChat(currentChatId);
      } else {
        const result = await deleteChatAction({ chatId: currentChatId });
        if (!result.success) {
          throw new Error(result.error);
        }
        onNewChat?.();
        toast.success(t("chat_deleted"));
      }
    } catch {
      toast.error(t("failed_delete_chat"));
    } finally {
      setIsDeletingChat(false);
    }
  };

  return (
    <div
      className={cn(
        "flex items-center justify-between p-4 border-b border-white/5 bg-zinc-950/20 backdrop-blur-md relative overflow-hidden",
        className,
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-brand/5 to-transparent pointer-events-none" />
      {/* Left: Branding */}
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-gradient-to-br from-brand to-orange-600 flex items-center justify-center shadow-lg shadow-brand/20 shrink-0">
          <Sparkles className="size-5 text-white" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">{t("ai_assistant")}</h2>
          <p className="text-xs text-muted-foreground">{locationName}</p>
        </div>
      </div>

      {/* Right: History Controls */}
      {showHistoryControls && (
        <div className="flex items-center gap-2">
          {isEditingTitle && hasValue(currentChatId) ? (
            <div className="flex items-center gap-1.5 bg-zinc-900/60 p-1 rounded-lg border border-white/10">
              <Input
                value={editedTitle}
                maxLength={80}
                onChange={(e) => setEditedTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleSaveRename();
                  } else if (e.key === "Escape") {
                    handleCancelRename();
                  }
                }}
                className="h-7 w-[160px] text-xs bg-transparent border-none focus-visible:ring-0 px-2"
                placeholder={t("rename_chat")}
                autoFocus
              />
              <Button
                variant="ghost"
                size="sm"
                className="size-7 p-0 text-green-400 hover:text-green-300 hover:bg-green-500/10"
                onClick={() => void handleSaveRename()}
                disabled={isRenaming || !hasValue(editedTitle)}
                aria-label={t("save")}
              >
                {isRenaming ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="size-7 p-0 text-zinc-400 hover:text-white hover:bg-white/5"
                onClick={handleCancelRename}
                disabled={isRenaming}
                aria-label={t("cancel")}
              >
                <X className="size-3.5" />
              </Button>
            </div>
          ) : (
            <>
              <Select
                value={currentChatId ?? undefined}
                onValueChange={(value) => {
                  if (hasValue(value)) {
                    onChatSelect?.(value);
                  }
                }}
                disabled={isLoadingChats || isChatBusy || chatList.length === 0}
              >
                <SelectTrigger
                  className="h-8 w-[200px] text-xs bg-zinc-900/50 border-white/10 hover:border-brand/30 transition-colors"
                  aria-label={t("chat_history")}
                >
                  <SelectValue
                    placeholder={
                      isLoadingChats ? t("loading_chats") : t("chat_history")
                    }
                  />
                </SelectTrigger>
                <CustomSelectContent>
                  {chatList.map((chat) => (
                    <SelectItem key={chat.id} value={chat.id}>
                      <div className="flex items-center justify-between gap-3 w-full">
                        <span className="truncate max-w-[120px]">
                          {getChatTitle(chat)}
                        </span>
                        <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">
                          {formatShortDate(chat.updatedAt ?? chat.createdAt)}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </CustomSelectContent>
              </Select>

              {/* Current Chat Actions: Rename & Delete */}
              {hasValue(currentChatId) && (
                <div className="flex items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="size-8 p-0 text-muted-foreground hover:text-white hover:bg-white/5"
                    onClick={handleStartRename}
                    disabled={isChatBusy || isDeletingChat}
                    aria-label={t("rename_chat")}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="size-8 p-0 text-muted-foreground hover:text-red-400 hover:bg-red-500/10"
                    onClick={() => void handleDelete()}
                    disabled={isChatBusy || isDeletingChat}
                    aria-label={t("delete_chat")}
                  >
                    {isDeletingChat ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                  </Button>
                </div>
              )}
            </>
          )}

          <Button
            variant="outline"
            size="sm"
            className="h-8 border-brand/20 bg-brand/5 text-brand hover:bg-brand/10 hover:border-brand/40"
            onClick={onNewChat}
            disabled={isCreatingChat || isChatBusy}
          >
            {isCreatingChat ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <>
                <Plus className="size-4 me-1" />
                {t("new_chat")}
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
