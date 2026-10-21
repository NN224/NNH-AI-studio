"use client";

import { useState } from "react";
import { History, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ChatHistoryList,
  useChatTitle,
  type ChatHistoryListProps,
} from "./chat-history-list";

export type ChatHeaderProps = Omit<ChatHistoryListProps, "onNavigate"> & {
  className?: string;
};

/**
 * Slim bar above the conversation: current chat title, plus the history sheet
 * and a new-chat button on screens where the history rail is hidden.
 */
export function ChatHeader({
  className,
  ...listProps
}: ChatHeaderProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const tAgent = useTranslations("agent");
  const isRtl = useLocale() === "ar";
  const getChatTitle = useChatTitle();
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const currentChat = listProps.chatList.find(
    (chat) => chat.id === listProps.currentChatId,
  );
  const title =
    currentChat !== undefined ? getChatTitle(currentChat) : t("new_chat");

  return (
    <div
      className={cn(
        "flex h-12 shrink-0 items-center gap-1 border-b border-white/5 px-2 sm:px-4",
        className,
      )}
    >
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsSheetOpen(true)}
        aria-label={tAgent("chat_history")}
        className="size-9 p-0 text-zinc-400 hover:bg-zinc-900 hover:text-white lg:hidden"
      >
        <History className="size-4" />
      </Button>

      <h2
        dir="auto"
        className="min-w-0 flex-1 truncate px-1 text-sm font-medium text-zinc-200"
      >
        {title}
      </h2>

      <Button
        variant="ghost"
        size="sm"
        onClick={listProps.onNewChat}
        disabled={listProps.isCreatingChat || listProps.isChatBusy}
        aria-label={t("new_chat")}
        className="size-9 p-0 text-zinc-400 hover:bg-zinc-900 hover:text-white lg:hidden"
      >
        <Plus className="size-4" />
      </Button>

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent
          side={isRtl ? "right" : "left"}
          className="flex w-[85vw] max-w-xs flex-col border-white/5 bg-zinc-950 p-0 pt-12"
        >
          <SheetTitle className="sr-only">{tAgent("chat_history")}</SheetTitle>
          <ChatHistoryList
            {...listProps}
            onNavigate={() => setIsSheetOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </div>
  );
}
