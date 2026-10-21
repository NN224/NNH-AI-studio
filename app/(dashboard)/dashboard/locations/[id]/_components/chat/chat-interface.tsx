"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Loader2, Send, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ChatHeader } from "./chat-header";
import { ChatHistoryList } from "./chat-history-list";
import { ChatMessages } from "./chat-messages";
import { ChatLoading } from "@/components/agent/chat-loading";
import {
  EmptyChatState,
  type LocationStats,
} from "@/components/agent/empty-chat-state";
import { cn } from "@/lib/utils";
import type { Chat, UIMessage } from "../../_hooks/use-chat-management";

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

// ============================================================================
// Types
// ============================================================================

export interface ChatInterfaceProps {
  /**
   * Location data
   */
  locationId: string;
  locationName: string;

  /**
   * Chat state from useChatManagement
   */
  currentChatId: string | null;
  chatList: Chat[];
  isLoadingChats: boolean;
  isCreatingChat: boolean;
  isLoadingHistory: boolean;
  historyError: string | null;
  isChatEmpty: boolean;
  messages: UIMessage[];
  isLoading: boolean;
  input: string;
  setInput: (val: string) => void;

  /**
   * Actions from useChatManagement
   */
  handleSend: () => Promise<void>;
  handleKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  handleSuggestedPrompt: (prompt: string) => Promise<void>;
  handleSelectChat: (id: string) => Promise<void>;
  createNewChat: () => Promise<void>;
  renameChat?: (chatId: string, newTitle: string) => Promise<void>;
  deleteChat?: (chatId: string) => Promise<void>;
  loadChatHistory: (id?: string | null) => Promise<void>;

  /**
   * Refs
   */
  scrollRef: React.RefObject<HTMLDivElement | null>;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;

  /**
   * Additional props
   */
  agentStats: LocationStats;
  /** Assistant chat messages this month; limit/remaining are Infinity when unlimited */
  chatUsed: number;
  chatLimit: number;
  chatRemaining: number;
  isGoogleConnected?: boolean;
  googleStatus?: string;
  onApproveReply: (reviewId: string, replyText: string) => Promise<void>;
  onApproveToolAction?: (
    actionName: string,
    confirmationData: Record<string, unknown>,
  ) => Promise<void>;
  onActionClick?: (action: {
    reviewId: string;
    reviewerName: string;
    rating: number;
    comment: string;
  }) => void;
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

/**
 * ChatInterface - Shared chat UI component
 *
 * Centralizes the chat message list, input, and headers.
 * Used across different location tabs.
 */
export function ChatInterface({
  locationId,
  locationName,
  currentChatId,
  chatList,
  isLoadingChats,
  isCreatingChat,
  isLoadingHistory,
  historyError,
  isChatEmpty,
  messages,
  isLoading,
  input,
  setInput,
  handleSend,
  handleKeyDown,
  handleSuggestedPrompt,
  handleSelectChat,
  createNewChat,
  renameChat,
  deleteChat,
  loadChatHistory,
  scrollRef,
  textareaRef,
  agentStats,
  chatLimit,
  chatRemaining,
  isGoogleConnected = true,
  onApproveReply,
  onApproveToolAction,
  onActionClick,
  className,
}: ChatInterfaceProps): React.JSX.Element {
  const tOverview = useTranslations("overview_page");
  const tAgent = useTranslations("agent");
  const locale = useLocale();

  const [sentThisSession, setSentThisSession] = useState(0);

  useEffect(() => {
    setSentThisSession(0);
  }, [chatRemaining]);

  const isFiniteQuota = Number.isFinite(chatLimit);
  const effectiveRemaining = isFiniteQuota
    ? Math.max(0, chatRemaining - sentThisSession)
    : chatRemaining;
  const quotaExhausted = isFiniteQuota && effectiveRemaining <= 0;
  const isInputDisabled = isLoading || quotaExhausted;
  const isRtl = locale === "ar";
  const trimmedInput = input.trim();

  const onSend = async (): Promise<void> => {
    if (trimmedInput === "" || isInputDisabled) return;
    if (isFiniteQuota) {
      setSentThisSession((prev) => prev + 1);
    }
    await handleSend();
  };

  const onSuggestedPrompt = async (prompt: string): Promise<void> => {
    if (prompt.trim() === "" || isInputDisabled) return;
    if (isFiniteQuota) {
      setSentThisSession((prev) => prev + 1);
    }
    await handleSuggestedPrompt(prompt);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void onSend();
      return;
    }
    handleKeyDown(e);
  };

  // Grow the composer with its content, up to a cap, and shrink it back after sending.
  useEffect(() => {
    const el = textareaRef.current;
    if (el === null) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [input, textareaRef]);

  const historyProps = {
    chatList,
    currentChatId,
    isLoadingChats,
    isCreatingChat,
    isChatBusy: isLoading || isLoadingHistory,
    onChatSelect: (id: string): void => {
      void handleSelectChat(id);
    },
    onNewChat: (): void => {
      void createNewChat();
    },
    onRenameChat: renameChat,
    onDeleteChat: deleteChat,
  };

  const renderChatBody = (): React.JSX.Element => {
    if (isLoadingHistory) {
      return (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
            <span>{tOverview("loading_chat_history")}</span>
          </div>
        </div>
      );
    }

    if (hasValue(historyError)) {
      return (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex flex-col items-center gap-3 text-sm text-zinc-400">
            <span>{historyError}</span>
            <Button
              variant="outline"
              size="sm"
              className="border-zinc-700 bg-transparent"
              onClick={() => {
                void loadChatHistory();
              }}
            >
              {tOverview("retry")}
            </Button>
          </div>
        </div>
      );
    }

    if (isChatEmpty) {
      return (
        <EmptyChatState
          stats={agentStats}
          locationName={locationName}
          activeTab="assistant"
          onSuggestedPrompt={(prompt) => {
            void onSuggestedPrompt(prompt);
          }}
          upgradeRequired={quotaExhausted}
          showInput={false}
        />
      );
    }

    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6">
        <ChatMessages
          messages={messages}
          locationId={locationId}
          chatId={currentChatId}
          onApproveReply={onApproveReply}
          onApproveToolAction={onApproveToolAction}
          onActionClick={onActionClick}
        />
        {isLoading && <ChatLoading />}
      </div>
    );
  };

  return (
    <div className={cn("flex min-h-0 flex-1 overflow-hidden", className)}>
      <aside className="hidden w-64 shrink-0 flex-col border-e border-white/5 lg:flex">
        <ChatHistoryList {...historyProps} />
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <ChatHeader {...historyProps} />

        <div
          ref={scrollRef}
          role="log"
          aria-live="polite"
          className={cn(
            "flex min-h-0 flex-1 flex-col overflow-y-auto scrollbar-thin",
            isRtl ? "font-arabic" : "font-sans",
          )}
        >
          {renderChatBody()}
        </div>

        <div className="shrink-0 border-t border-white/5">
          <div className="mx-auto w-full max-w-3xl space-y-2 px-4 py-3">
            {!isGoogleConnected && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-200 sm:text-sm"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <AlertTriangle className="size-4 shrink-0 text-amber-400" />
                  <span dir="auto" className="truncate">
                    {tAgent("google_disconnected_banner")}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="h-7 shrink-0 border-amber-500/30 text-xs text-amber-300 hover:bg-amber-500/20 hover:text-amber-100"
                >
                  <Link href="/dashboard/settings?tab=connected">
                    {tAgent("reconnect_google")}
                  </Link>
                </Button>
              </div>
            )}

            <div className="flex items-end gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 px-3 py-2 transition-colors focus-within:border-zinc-600">
              <Textarea
                ref={textareaRef}
                dir="auto"
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={tOverview("chat_placeholder")}
                className="max-h-[200px] min-h-[40px] resize-none border-0 bg-transparent px-1 py-2 text-[15px] leading-6 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                disabled={isInputDisabled}
                aria-label={tOverview("chat_placeholder")}
              />
              <Button
                type="button"
                onClick={() => {
                  void onSend();
                }}
                disabled={trimmedInput === "" || isInputDisabled}
                className="mb-0.5 size-9 shrink-0 rounded-xl bg-primary p-0 text-primary-foreground hover:bg-primary/90 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:opacity-100"
                aria-label={
                  isLoading
                    ? tOverview("sending_message")
                    : tOverview("send_message")
                }
              >
                {isLoading ? (
                  <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
                ) : (
                  <Send className="size-4 rtl:-scale-x-100" />
                )}
              </Button>
            </div>

            {isFiniteQuota && (
              <p dir="auto" className="px-1 text-xs text-zinc-500">
                {quotaExhausted ? (
                  <>
                    {tAgent("quota_used_limit", { limit: chatLimit })}{" "}
                    <Link
                      href="/pricing"
                      className="font-medium text-zinc-300 underline-offset-4 hover:underline"
                    >
                      {tAgent("upgrade_for_unlimited")}
                    </Link>
                  </>
                ) : (
                  tAgent("quota_remaining_messages", {
                    remaining: effectiveRemaining,
                    limit: chatLimit,
                  })
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
