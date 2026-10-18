"use client";

import { useTranslations, useLocale } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2,
  Sparkles,
  Send,
  MessageSquare,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ChatHeader, ChatMessages } from "./";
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
  loadChatHistory,
  scrollRef,
  textareaRef,
  agentStats,
  chatUsed,
  chatLimit,
  chatRemaining,
  onApproveReply,
  onApproveToolAction,
  onActionClick,
  className,
}: ChatInterfaceProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const tPlan = useTranslations("plan");
  const locale = useLocale();
  const upgradeRequired = chatRemaining <= 0;
  const showChatMeter = Number.isFinite(chatLimit);
  const isRtl = locale === "ar";
  const trimmedInput = input.trim();

  const renderChatContent = (): React.JSX.Element => {
    if (isLoadingHistory) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 flex items-center justify-center"
        >
          <div className="flex flex-col items-center gap-3 text-muted-foreground">
            <Loader2 className="size-6 animate-spin text-brand" />
            <span className="text-sm">{t("loading_chat_history")}</span>
          </div>
        </motion.div>
      );
    }

    if (hasValue(historyError)) {
      return (
        <div className="flex-1 flex items-center justify-center">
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
              {t("retry")}
            </Button>
          </div>
        </div>
      );
    }

    if (isChatEmpty) {
      return (
        <EmptyChatState
          activeTab="assistant"
          onSuggestedPrompt={(prompt) => {
            void handleSuggestedPrompt(prompt);
          }}
          upgradeRequired={upgradeRequired}
          stats={agentStats}
        />
      );
    }

    return (
      <>
        {/* Messages */}
        <div
          ref={scrollRef}
          className={cn(
            "flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin",
            isRtl ? "font-arabic" : "font-sans",
          )}
        >
          <ChatMessages
            messages={messages}
            locationId={locationId}
            onApproveReply={onApproveReply}
            onApproveToolAction={onApproveToolAction}
            onActionClick={onActionClick}
          />
          {isLoading && <ChatLoading />}
        </div>

        {/* Input */}
        <div className="p-4 border-t border-white/5 bg-zinc-900/20 space-y-4">
          {/* Suggested Quick Actions - show when messages are present but input is empty */}
          <AnimatePresence>
            {messages.length > 0 && trimmedInput === "" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex flex-wrap gap-2"
              >
                {[
                  {
                    label: t("action_reply_pending"),
                    icon: MessageSquare,
                    prompt: t("prompt_reply_pending"),
                  },
                  {
                    label: t("action_create_post"),
                    icon: Sparkles,
                    prompt: t("prompt_create_post"),
                  },
                  {
                    label: t("action_daily_briefing"),
                    icon: BarChart3,
                    prompt: t("prompt_daily_briefing"),
                  },
                ].map((action, i) => (
                  <Button
                    key={i}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      void handleSuggestedPrompt(action.prompt);
                    }}
                    className="h-8 text-[10px] uppercase font-bold tracking-wider border-brand/20 bg-brand/5 text-brand hover:bg-brand/10 hover:border-brand/40 transition-all duration-300 rounded-full"
                  >
                    <action.icon className="size-3 mr-1.5" />
                    {action.label}
                  </Button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-2 relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-brand/20 to-orange-600/20 rounded-xl blur opacity-0 group-focus-within:opacity-100 transition duration-500 pointer-events-none" />
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("chat_placeholder")}
              className="relative min-h-[60px] resize-none bg-zinc-900/50 border-white/10 focus:border-brand/50 transition-all duration-300"
              disabled={isLoading}
              aria-label={t("chat_placeholder")}
            />
            <Button
              onClick={() => {
                void handleSend();
              }}
              disabled={trimmedInput === "" || isLoading}
              className="shrink-0 bg-gradient-to-r from-brand to-orange-600 hover:from-brand/90 hover:to-orange-600/90"
              aria-label={isLoading ? t("sending_message") : t("send_message")}
            >
              {isLoading ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <Send className="size-5" />
              )}
            </Button>
          </div>
          {showChatMeter && (
            <p className="text-xs text-muted-foreground">
              {tPlan("usage_meter", { used: chatUsed, limit: chatLimit })}
            </p>
          )}
        </div>
      </>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={cn(
        "flex-1 flex flex-col min-h-[500px] border border-brand/20 bg-zinc-950/40 backdrop-blur-xl shadow-2xl rounded-2xl relative overflow-hidden",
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
      />

      {/* Chat Content */}
      {renderChatContent()}
    </motion.div>
  );
}
