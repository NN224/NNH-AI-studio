"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatComposer } from "./chat-composer";
import { ChatHeader } from "./chat-header";
import { ChatHistoryList } from "./chat-history-list";
import { ChatMessages } from "./chat-messages";
import { ChatLoading } from "./chat-loading";
import { EmptyChatState, type LocationStats } from "./empty-chat-state";
import { cn } from "@/lib/utils";
import { hasPendingApproval } from "./tool-parts";
import type { AssistantQuotas } from "./starter-cost";
import type { Chat, UIMessage } from "../../_hooks/use-chat-management";

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

// ============================================================================
// Types
// ============================================================================

interface ChatInterfaceProps {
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
  quotas: AssistantQuotas;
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
  quotas,
  isGoogleConnected = true,
  onApproveReply,
  onApproveToolAction,
  onActionClick,
  className,
}: ChatInterfaceProps): React.JSX.Element {
  const tOverview = useTranslations("overview_page");
  const locale = useLocale();

  const [sentThisSession, setSentThisSession] = useState(0);
  const approvalPending = useMemo(
    () => hasPendingApproval(messages),
    [messages],
  );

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

  const onSend = async (): Promise<void> => {
    if (input.trim() === "" || isInputDisabled) return;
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
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
            <span>{tOverview("loading_chat_history")}</span>
          </div>
        </div>
      );
    }

    if (hasValue(historyError)) {
      return (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
            <span>{historyError}</span>
            <Button
              variant="outline"
              size="sm"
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
          quotas={quotas}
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
      <aside className="hidden w-64 shrink-0 flex-col border-e border-border lg:flex">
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

        <ChatComposer
          input={input}
          setInput={setInput}
          onSend={() => {
            void onSend();
          }}
          onKeyDown={onKeyDown}
          textareaRef={textareaRef}
          isLoading={isLoading}
          isInputDisabled={isInputDisabled}
          approvalPending={approvalPending}
          isGoogleConnected={isGoogleConnected}
          chatLimit={chatLimit}
          remaining={effectiveRemaining}
          quotaExhausted={quotaExhausted}
          quotas={quotas}
        />
      </div>
    </div>
  );
}
