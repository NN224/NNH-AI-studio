"use client";

import { Bot, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ToolMessageRenderer } from "@/components/agent/tool-message-renderer";

// ============================================================================
// Types
// ============================================================================

interface MessagePart {
  type: string;
  text?: string;
}

export interface UIMessage {
  id?: string;
  role: "user" | "assistant" | "system";
  parts?: MessagePart[];
  content?: string | unknown;
}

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
  if (message.parts && Array.isArray(message.parts)) {
    const textParts = message.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text || "")
      .filter(Boolean)
      .join("");
    if (textParts) return textParts;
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
  className,
}: ChatMessagesProps) {
  return (
    <div className={cn("space-y-4", className)}>
      {messages.map((message, index) => (
        <div
          key={message.id ?? `msg-${index}`}
          className={cn(
            "flex gap-3",
            message.role === "user" ? "justify-end" : "justify-start",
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
              "max-w-[80%] rounded-2xl px-4 py-3",
              message.role === "user"
                ? "bg-brand text-white"
                : "bg-zinc-900/50 border border-zinc-800 max-h-[320px] overflow-y-auto pr-1",
            )}
          >
            {message.role === "assistant" ? (
              <ToolMessageRenderer
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                message={message as any}
                locationId={locationId}
                onApproveReply={onApproveReply}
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
        </div>
      ))}
    </div>
  );
}
