"use client";

import { cn } from "@/lib/utils";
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

  /** Current chat, so approval cards can record approve/reject on reload. */
  chatId?: string | null;

  /**
   * Callback for handling AI-generated reply approvals
   */
  onApproveReply: (reviewId: string, replyText: string) => Promise<void>;

  /**
   * Callback for publishing suggested posts
   */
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
      .map((part) => (part.text ?? "").trim())
      .filter((text) => text !== "")
      .join("\n\n");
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
 * User messages sit in a bubble on the reader's end; assistant replies are
 * plain text with their tool cards underneath.
 * Uses ToolMessageRenderer for assistant messages to handle generative UI.
 */
export function ChatMessages({
  messages,
  locationId,
  chatId,
  onApproveReply,
  onApproveToolAction,
  onActionClick,
  className,
}: ChatMessagesProps): React.JSX.Element {
  return (
    <div className={cn("space-y-6", className)}>
      {messages.map((message, index) =>
        message.role === "user" ? (
          <div key={message.id ?? `msg-${index}`} className="flex justify-end">
            <p
              dir="auto"
              className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-zinc-800 px-4 py-2.5 text-[15px] leading-7 text-zinc-100"
            >
              {getMessageText(message)}
            </p>
          </div>
        ) : (
          <div
            key={message.id ?? `msg-${index}`}
            dir="auto"
            className="w-full text-[15px] leading-7 text-zinc-200"
          >
            <ToolMessageRenderer
              message={message}
              locationId={locationId}
              chatId={chatId ?? undefined}
              onApproveReply={onApproveReply}
              onApproveToolAction={onApproveToolAction}
              onActionClick={onActionClick}
            />
          </div>
        ),
      )}
    </div>
  );
}
