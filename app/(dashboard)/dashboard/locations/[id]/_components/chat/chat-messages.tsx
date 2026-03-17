"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Bot, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ToolMessageRenderer } from "@/components/agent/tool-message-renderer";

// ============================================================================
// Types
// ============================================================================

import type { UIMessage as BaseUIMessage } from "../../_hooks/use-chat-management";

export type UIMessage = BaseUIMessage;

export interface ChatMessagesProps {
  /**
   * Array of chat messages to display
   */
  messages: UIMessage[];

  /**
   * Location ID for agent actions
   */
  locationId: string;

  /**
   * Callback for handling AI-generated reply approvals
   */
  onApproveReply: (reviewId: string, replyText: string) => Promise<void>;

  /**
   * Callback for publishing suggested posts
   */
  onPublishPost: (
    locationId: string,
    content: string,
    callToAction?: string,
  ) => Promise<void>;
  onApproveToolAction?: (
    actionName: string,
    confirmationData: Record<string, unknown>,
  ) => Promise<void>;

  /**
   * Callback when user clicks a pending action (e.g. from ActionListCard)
   */
  onActionClick?: (action: {
    reviewId: string;
    reviewerName: string;
    rating: number;
    comment: string;
  }) => void;

  /**
   * Optional className for styling
   */
  className?: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Extract text content from UIMessage
 */
function getMessageText(message: UIMessage): string {
  // Try parts first
  if (Array.isArray(message.parts)) {
    const textParts = message.parts
      .filter(
        (part): part is { type: "text"; text?: string } => part.type === "text",
      )
      .map((part) => part.text ?? "")
      .filter((text) => text !== "")
      .join("");
    if (textParts.trim() !== "") return textParts;
  }

  // Fallback to content property
  if (typeof message.content === "string") {
    return message.content;
  }

  return "";
}

// ============================================================================
// Component
// ============================================================================

/**
 * ChatMessages - Renders list of chat messages
 *
 * Displays user and assistant messages with proper avatars and formatting.
 * Uses ToolMessageRenderer for assistant messages to handle generative UI.
 *
 * @example
 * <ChatMessages
 *   messages={messages}
 *   locationId={location.id}
 *   onApproveReply={handleApproveReply}
 * />
 */
export function ChatMessages({
  messages,
  locationId,
  onApproveReply,
  onPublishPost,
  onApproveToolAction,
  onActionClick,
  className,
}: ChatMessagesProps): React.JSX.Element {
  return (
    <div className={cn("space-y-4", className)}>
      <AnimatePresence initial={false}>
        {messages.map((message, index) => (
          <motion.div
            key={message.id ?? `msg-${index}`}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={cn(
              "flex gap-3",
              message.role === "user" ? "flex-row-reverse" : "flex-row",
            )}
          >
            {/* Assistant Avatar */}
            {message.role === "assistant" && (
              <Avatar className="size-8 shrink-0">
                <AvatarFallback className="bg-gradient-to-br from-brand to-orange-600">
                  <Bot className="size-4 text-white" />
                </AvatarFallback>
              </Avatar>
            )}

            {/* Message Content */}
            <div
              className={cn(
                "max-w-[80%] rounded-2xl px-4 py-3 shadow-lg transition-all duration-300",
                message.role === "user"
                  ? "bg-gradient-to-br from-brand to-orange-600 text-white rounded-tr-none"
                  : "bg-zinc-900/50 backdrop-blur-md border border-white/5 rounded-tl-none pr-1 overflow-y-auto",
              )}
              style={
                message.role === "assistant"
                  ? { maxHeight: "var(--chat-max-height, 50vh)" }
                  : undefined
              }
            >
              {message.role === "assistant" ? (
                <ToolMessageRenderer
                  message={message}
                  locationId={locationId}
                  onApproveReply={onApproveReply}
                  onPublishPost={onPublishPost}
                  onApproveToolAction={onApproveToolAction}
                  onActionClick={onActionClick}
                />
              ) : (
                <p className="text-sm whitespace-pre-wrap">
                  {getMessageText(message)}
                </p>
              )}
            </div>

            {/* User Avatar */}
            {message.role === "user" && (
              <Avatar className="size-8 shrink-0">
                <AvatarFallback className="bg-blue-500">
                  <User className="size-4 text-white" />
                </AvatarFallback>
              </Avatar>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
