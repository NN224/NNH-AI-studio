"use client";

import { Sparkles, Plus, Loader2 } from "lucide-react";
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
  metadata?: { tabName?: string } | null;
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
   * Whether new chat creation is in progress
   */
  isCreatingChat?: boolean;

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
  isCreatingChat = false,
  onChatSelect,
  onNewChat,
  className,
}: ChatHeaderProps) {
  const t = useTranslations("overview_page");
  const tTabs = useTranslations("location_layout");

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

  const getChatTitle = (chat: Chat) => {
    const tabName = chat.metadata?.tabName;
    const labelKey = tabName ? TAB_LABEL_KEYS[tabName] : undefined;
    const normalizedTitle = chat.title.trim().toLowerCase();
    const normalizedTab = tabName?.toLowerCase();
    const isTabTitle =
      normalizedTab &&
      (normalizedTitle === normalizedTab ||
        normalizedTitle === `${normalizedTab} chat`);

    if (labelKey && isTabTitle) {
      return tTabs(labelKey);
    }
    return chat.title;
  };

  return (
    <div
      className={cn(
        "flex items-center justify-between p-4 border-b border-zinc-800",
        className,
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
                  {getChatTitle(chat)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            className="h-8"
            onClick={onNewChat}
            disabled={isCreatingChat}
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
