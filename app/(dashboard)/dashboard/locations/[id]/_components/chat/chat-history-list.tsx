"use client";

import { useState } from "react";
import { Plus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Chat } from "../../_hooks/use-chat-management";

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

/** Older chats were titled after the tab they started in; show that tab's label instead. */
export function useChatTitle(): (chat: Chat) => string {
  const tTabs = useTranslations("location_layout");
  const tOverview = useTranslations("overview_page");
  return (chat: Chat): string => {
    const tabName = (chat.metadata as { tabName?: string } | null)?.tabName;
    const title = (chat.title ?? "").trim();
    if (tabName !== undefined && tabName.trim() !== "") {
      const normalizedTab = tabName.trim().toLowerCase();
      const normalizedTitle = title.toLowerCase();
      const labelKey = TAB_LABEL_KEYS[tabName];
      if (
        labelKey !== undefined &&
        (normalizedTitle === normalizedTab ||
          normalizedTitle === `${normalizedTab} chat`)
      ) {
        return tTabs(labelKey);
      }
    }
    return title !== "" ? title : tOverview("new_chat");
  };
}

export interface ChatHistoryListProps {
  chatList: Chat[];
  currentChatId: string | null;
  isLoadingChats: boolean;
  isCreatingChat: boolean;
  isChatBusy: boolean;
  onChatSelect: (chatId: string) => void;
  onNewChat: () => void;
  onRenameChat?: (chatId: string, newTitle: string) => Promise<void>;
  onDeleteChat?: (chatId: string) => Promise<void>;
  /** Called after the user picks or starts a chat (closes the mobile sheet). */
  onNavigate?: () => void;
}

export function ChatHistoryList({
  chatList,
  currentChatId,
  isLoadingChats,
  isCreatingChat,
  isChatBusy,
  onChatSelect,
  onNewChat,
  onRenameChat,
  onDeleteChat,
  onNavigate,
}: ChatHistoryListProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const tAgent = useTranslations("agent");
  const locale = useLocale();
  const getChatTitle = useChatTitle();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedTitle, setEditedTitle] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
  });

  const startRename = (chat: Chat): void => {
    setEditingId(chat.id);
    setEditedTitle(getChatTitle(chat));
  };

  const saveRename = async (): Promise<void> => {
    const title = editedTitle.trim().slice(0, 80);
    if (editingId === null || title === "" || onRenameChat === undefined) {
      setEditingId(null);
      return;
    }
    setIsRenaming(true);
    try {
      // The hook shows its own success toast.
      await onRenameChat(editingId, title);
      setEditingId(null);
    } catch {
      toast.error(t("failed_rename_chat"));
    } finally {
      setIsRenaming(false);
    }
  };

  const confirmDelete = async (): Promise<void> => {
    if (pendingDeleteId === null || onDeleteChat === undefined) return;
    setIsDeleting(true);
    try {
      await onDeleteChat(pendingDeleteId);
      setPendingDeleteId(null);
    } catch {
      toast.error(t("failed_delete_chat"));
    } finally {
      setIsDeleting(false);
    }
  };

  const renderList = (): React.JSX.Element => {
    if (isLoadingChats && chatList.length === 0) {
      return (
        <div className="space-y-1 px-1" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-12 rounded-lg bg-zinc-900 animate-pulse motion-reduce:animate-none"
            />
          ))}
        </div>
      );
    }

    if (chatList.length === 0) {
      return (
        <p className="px-3 py-6 text-sm text-zinc-500">
          {tAgent("no_conversations")}
        </p>
      );
    }

    return (
      <ul className="space-y-0.5">
        {chatList.map((chat) => {
          const isActive = chat.id === currentChatId;
          const title = getChatTitle(chat);

          if (editingId === chat.id) {
            return (
              <li key={chat.id} className="px-1 py-1">
                <Input
                  value={editedTitle}
                  maxLength={80}
                  autoFocus
                  dir="auto"
                  disabled={isRenaming}
                  aria-label={t("rename_chat")}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  onBlur={() => void saveRename()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void saveRename();
                    } else if (e.key === "Escape") {
                      setEditingId(null);
                    }
                  }}
                  className="h-9 border-zinc-700 bg-zinc-900 text-sm"
                />
              </li>
            );
          }

          return (
            <li key={chat.id} className="group relative">
              <button
                type="button"
                disabled={isChatBusy && !isActive}
                aria-current={isActive ? "true" : undefined}
                onClick={() => {
                  if (!isActive) onChatSelect(chat.id);
                  onNavigate?.();
                }}
                className={cn(
                  "relative w-full rounded-lg py-2 ps-3 pe-9 text-start transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-600",
                  isActive
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-200",
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-primary"
                  />
                )}
                <span dir="auto" className="block truncate text-sm">
                  {title}
                </span>
                <span className="block text-xs text-zinc-500">
                  {dateFormatter.format(
                    new Date(chat.updatedAt ?? chat.createdAt),
                  )}
                </span>
              </button>

              {(onRenameChat !== undefined || onDeleteChat !== undefined) && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isChatBusy}
                      aria-label={tAgent("more_actions")}
                      className={cn(
                        "absolute end-1 top-1/2 size-7 -translate-y-1/2 p-0 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200",
                        "opacity-0 focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100",
                        isActive && "opacity-100",
                      )}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    {onRenameChat !== undefined && (
                      <DropdownMenuItem onSelect={() => startRename(chat)}>
                        <Pencil className="size-4 me-2" />
                        {t("rename_chat")}
                      </DropdownMenuItem>
                    )}
                    {onDeleteChat !== undefined && (
                      <DropdownMenuItem
                        onSelect={() => setPendingDeleteId(chat.id)}
                        className="text-red-400 focus:text-red-300"
                      >
                        <Trash2 className="size-4 me-2" />
                        {t("delete_chat")}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 p-3">
        <Button
          type="button"
          variant="outline"
          disabled={isCreatingChat || isChatBusy}
          onClick={() => {
            onNewChat();
            onNavigate?.();
          }}
          className="w-full justify-start gap-2 border-zinc-800 bg-transparent text-zinc-200 hover:bg-zinc-900 hover:text-white"
        >
          <Plus className="size-4" />
          {t("new_chat")}
        </Button>
      </div>

      <nav
        aria-label={tAgent("chat_history")}
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-3"
      >
        {renderList()}
      </nav>

      <AlertDialog
        open={pendingDeleteId !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setPendingDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tAgent("delete_chat_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {tAgent("delete_chat_confirm_desc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
              className="bg-red-600 text-white hover:bg-red-600/90"
            >
              {t("delete_chat")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
