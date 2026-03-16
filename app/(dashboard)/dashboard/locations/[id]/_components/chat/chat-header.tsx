"use client";

import { Sparkles, Plus, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
 * Renders branding plus optional in-header chat history controls.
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
  isCreatingChat = false,
  isChatBusy = false,
  onChatSelect,
  onNewChat,
  className,
}: ChatHeaderProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const tTabs = useTranslations("location_layout");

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
            onValueChange={(value) => {
              if (hasValue(value)) {
                onChatSelect?.(value);
              }
            }}
            disabled={isLoadingChats || isChatBusy || chatList.length === 0}
          >
            <SelectTrigger className="h-8 w-[180px] text-xs bg-zinc-900/50 border-white/10 hover:border-brand/30 transition-colors">
              <SelectValue
                placeholder={
                  isLoadingChats ? t("loading_chats") : t("chat_history")
                }
              />
            </SelectTrigger>
            <CustomSelectContent>
              {chatList.map((chat) => (
                <SelectItem key={chat.id} value={chat.id}>
                  {getChatTitle(chat)}
                </SelectItem>
              ))}
            </CustomSelectContent>
          </Select>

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
                <Plus className="size-4 mr-1" />
                {t("new_chat")}
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
