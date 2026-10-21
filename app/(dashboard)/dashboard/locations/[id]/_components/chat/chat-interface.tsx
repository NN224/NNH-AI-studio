"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  Loader2,
  Sparkles,
  Send,
  MessageSquare,
  BarChart3,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ChatHeader, ChatMessages } from "./";
import { ChatLoading } from "@/components/agent/chat-loading";
import {
  EmptyChatState,
  type LocationStats,
} from "@/components/agent/empty-chat-state";
import {
  buildQuickActions,
  type QuickAction,
} from "@/components/agent/quick-actions";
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

function getChipIcon(iconName: QuickAction["iconName"]): React.JSX.Element {
  switch (iconName) {
    case "unhappy":
      return <AlertTriangle className="size-3 me-1.5 text-red-400" />;
    case "replies":
      return <MessageSquare className="size-3 me-1.5" />;
    case "post":
      return <Sparkles className="size-3 me-1.5 text-amber-400" />;
    case "performance":
      return <BarChart3 className="size-3 me-1.5 text-blue-400" />;
    case "complaints":
      return <AlertCircle className="size-3 me-1.5 text-orange-400" />;
    default:
      return <Sparkles className="size-3 me-1.5" />;
  }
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

  // Unified context-aware quick actions
  const quickActions = useMemo(() => {
    return buildQuickActions(agentStats, (key, params) => tAgent(key, params));
  }, [agentStats, tAgent]);

  const renderChatBody = (): React.JSX.Element => {
    if (isLoadingHistory) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 flex items-center justify-center p-6"
        >
          <div className="flex flex-col items-center gap-3 text-muted-foreground">
            <Loader2 className="size-6 animate-spin text-brand" />
            <span className="text-sm">{tOverview("loading_chat_history")}</span>
          </div>
        </motion.div>
      );
    }

    if (hasValue(historyError)) {
      return (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="flex flex-col items-center gap-3 text-muted-foreground">
            <Sparkles className="size-6 text-brand" />
            <span className="text-sm">{historyError}</span>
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
          showInput={false}
        />
      );
    }

    return (
      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        className={cn(
          "flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin",
          isRtl ? "font-arabic" : "font-sans",
        )}
      >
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
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={cn(
        "flex-1 flex flex-col min-h-0 sm:min-h-[500px] border border-brand/20 bg-zinc-950/40 backdrop-blur-xl shadow-2xl rounded-2xl relative overflow-hidden",
        "before:absolute before:inset-0 before:bg-gradient-to-br before:from-brand/5 before:to-orange-500/5 before:pointer-events-none",
        className,
      )}
    >
      {/* Shared header - history controls are needed on desktop and mobile */}
      <ChatHeader
        locationName={locationName}
        showHistoryControls={true}
        currentChatId={currentChatId}
        chatList={chatList}
        isLoadingChats={isLoadingChats}
        isCreatingChat={isCreatingChat}
        isChatBusy={isLoading || isLoadingHistory}
        onChatSelect={(id) => {
          void handleSelectChat(id);
        }}
        onNewChat={() => {
          void createNewChat();
        }}
        onRenameChat={renameChat}
        onDeleteChat={deleteChat}
      />

      {/* Chat Content Body */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {renderChatBody()}
      </div>

      {/* Input Area: rendered in BOTH empty and active states */}
      <div className="p-4 border-t border-white/5 bg-zinc-900/20 space-y-3">
        {/* Banner when Google is expired/disconnected */}
        {!isGoogleConnected && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="size-4 text-amber-400 shrink-0" />
              <span dir="auto" className="truncate">
                {tAgent("google_disconnected_banner")}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              asChild
              className="shrink-0 h-7 text-xs border-amber-500/30 text-amber-300 hover:bg-amber-500/20 hover:text-amber-100"
            >
              <Link href="/dashboard/settings?tab=connected">
                {tAgent("reconnect_google")}
              </Link>
            </Button>
          </div>
        )}

        {/* Suggested Quick Action Chips (when chat is empty) */}
        <AnimatePresence>
          {isChatEmpty && messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-wrap gap-2"
            >
              {quickActions.map((action) => (
                <Button
                  key={action.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={quotaExhausted}
                  onClick={() => {
                    void onSuggestedPrompt(action.prompt);
                  }}
                  aria-label={action.label}
                  className="h-8 text-[10px] uppercase font-bold tracking-wider border-brand/20 bg-brand/5 text-brand hover:bg-brand/10 hover:border-brand/40 transition-all duration-300 rounded-full"
                >
                  {getChipIcon(action.iconName)}
                  <span dir="auto">{action.label}</span>
                </Button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Textarea Input + Send Button */}
        <div className="flex gap-2 relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-brand/20 to-orange-600/20 rounded-xl blur opacity-0 group-focus-within:opacity-100 transition duration-500 pointer-events-none" />
          <Textarea
            ref={textareaRef}
            dir="auto"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={tOverview("chat_placeholder")}
            className="relative min-h-[60px] resize-none bg-zinc-900/50 border-white/10 focus:border-brand/50 transition-all duration-300 text-sm"
            disabled={isInputDisabled}
            aria-label={tOverview("chat_placeholder")}
          />
          <Button
            type="button"
            onClick={() => {
              void onSend();
            }}
            disabled={trimmedInput === "" || isInputDisabled}
            className="shrink-0 self-end bg-gradient-to-r from-brand to-orange-600 hover:from-brand/90 hover:to-orange-600/90 h-10 w-10 p-0"
            aria-label={
              isLoading
                ? tOverview("sending_message")
                : tOverview("send_message")
            }
          >
            {isLoading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <Send className="size-5" />
            )}
          </Button>
        </div>

        {/* Quota Usage Meter / Exhausted Notice */}
        {isFiniteQuota && (
          <div className="pt-0.5">
            {quotaExhausted ? (
              <p dir="auto" className="text-xs text-muted-foreground">
                {tAgent("quota_used_limit", { limit: chatLimit })}{" "}
                <Link
                  href="/pricing"
                  className="text-primary underline hover:text-primary/80 font-medium"
                >
                  {tAgent("upgrade_for_unlimited")}
                </Link>
              </p>
            ) : (
              <p dir="auto" className="text-xs text-muted-foreground">
                {tAgent("quota_remaining_messages", {
                  remaining: effectiveRemaining,
                  limit: chatLimit,
                })}
              </p>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
