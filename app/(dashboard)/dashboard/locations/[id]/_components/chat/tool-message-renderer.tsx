"use client";

import React, { memo, useMemo } from "react";
import { MarkdownRenderer } from "./markdown-renderer";
import { normalizeToolPart, type ToolCallResolution } from "./tool-parts";
import { Card } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { ToolResultRenderer } from "./tool-result-renderer";
import { PendingToolCard } from "./pending-tool-card";

// ============================================================================
// Types
// ============================================================================

interface ToolInvocation {
  type: "tool-invocation";
  toolInvocationId: string;
  toolName: string;
  args: Record<string, unknown>;
  state: "pending" | "result" | "error";
  result?: unknown;
  resolution?: ToolCallResolution;
}

interface TextPart {
  type: "text";
  text: string;
}

type MessagePart =
  | TextPart
  | ToolInvocation
  | { type: string; [key: string]: unknown };

interface Message {
  id?: string;
  chatId?: string;
  role: "user" | "assistant" | "system";
  content?: string;
  parts?: MessagePart[];
}

interface ToolMessageRendererProps {
  message: Message;
  locationId?: string;
  chatId?: string;
  /**
   * These callbacks are expected to be stable (useCallback in parent) to avoid
   * unnecessary re-renders in tool UI cards.
   */
  onApproveReply?: (reviewId: string, replyText: string) => Promise<void>;
  /**
   * These callbacks are expected to be stable (useCallback in parent) to avoid
   * unnecessary re-renders in tool UI cards.
   */
  onApproveToolAction?: (
    actionName: string,
    confirmationData: Record<string, unknown>,
  ) => Promise<void>;
  /**
   * These callbacks are expected to be stable (useCallback in parent) to avoid
   * unnecessary re-renders in tool UI cards.
   */
  onActionClick?: (action: {
    reviewId: string;
    reviewerName: string;
    rating: number;
    comment: string;
  }) => void;
}
const MemoPendingToolCard = memo(PendingToolCard);

// ============================================================================
// Main Component
// ============================================================================

function ToolMessageRendererComponent({
  message,
  locationId,
  chatId,
  onApproveReply,
  onApproveToolAction,
  onActionClick,
}: ToolMessageRendererProps): React.JSX.Element | null {
  const t = useTranslations("agent");
  const basePath =
    locationId !== undefined && locationId !== null && locationId !== ""
      ? `/dashboard/locations/${locationId}`
      : undefined;

  const effectiveChatId = chatId ?? message.chatId;

  // Parse message into text and tool parts
  const { textContent, toolInvocations } = useMemo(() => {
    let text = "";
    const tools: ToolInvocation[] = [];

    // Handle simple content string
    if (
      message.content !== undefined &&
      message.content !== null &&
      typeof message.content === "string"
    ) {
      text = message.content;
    }

    // Handle parts array
    if (
      message.parts !== undefined &&
      message.parts !== null &&
      Array.isArray(message.parts)
    ) {
      const textParts: string[] = [];
      for (const part of message.parts) {
        if (part.type === "text" && "text" in part) {
          const t = ((part as TextPart).text ?? "").trim();
          if (t !== "") {
            textParts.push(t);
          }
        } else {
          const tool = normalizeToolPart(part);
          if (tool !== null) {
            tools.push({ type: "tool-invocation", ...tool });
          }
        }
      }
      if (textParts.length > 0) {
        text = textParts.join("\n\n");
      }
    }

    return { textContent: text.trim(), toolInvocations: tools };
  }, [message]);

  // If no tool invocations, just render text
  if (toolInvocations.length === 0) {
    return textContent ? (
      <MarkdownRenderer content={textContent} basePath={basePath} />
    ) : null;
  }

  // Render text + tool cards
  return (
    <div className="space-y-3" aria-live="polite" aria-atomic="false">
      {/* Text content first */}
      {textContent && (
        <MarkdownRenderer content={textContent} basePath={basePath} />
      )}

      {/* Tool invocations */}
      {toolInvocations.map((tool) => (
        <div key={tool.toolInvocationId}>
          {tool.state === "pending" ? (
            <MemoPendingToolCard toolName={tool.toolName} />
          ) : tool.state === "error" ? (
            <Card className="p-3 border-danger-border/20 bg-danger-bg/10">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 text-danger shrink-0" />
                <span className="text-sm text-danger">
                  {t("tool_error", { tool: tool.toolName })}
                </span>
              </div>
            </Card>
          ) : (
            <ToolResultRenderer
              toolName={tool.toolName}
              result={tool.result}
              locationId={locationId}
              toolCallId={tool.toolInvocationId}
              chatId={effectiveChatId}
              resolution={tool.resolution}
              onApproveReply={onApproveReply}
              onApproveToolAction={onApproveToolAction}
              onActionClick={onActionClick}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// Memoize the main component to avoid unnecessary re-renders
export const ToolMessageRenderer = memo(
  ToolMessageRendererComponent,
  (prev, next) =>
    prev.message === next.message &&
    prev.locationId === next.locationId &&
    prev.chatId === next.chatId &&
    prev.onApproveReply === next.onApproveReply &&
    prev.onApproveToolAction === next.onApproveToolAction &&
    prev.onActionClick === next.onActionClick,
);

ToolMessageRenderer.displayName = "ToolMessageRenderer";
