"use client";

import { useChat, type UIMessage } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useCallback, useMemo } from "react";
import { Send, Loader2, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ReviewReplyCard } from "./review-reply-card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  DraftReplyResult,
  GetBusinessStatsResult,
} from "@/lib/ai/tools";

// ==================== TYPE DEFINITIONS ====================

interface AgentInterfaceProps {
  locationId?: string;
  chatId?: string;
  className?: string;
}

// Tool invocation types based on AI SDK v6
interface ToolInvocationBase {
  toolCallId: string;
  toolName: string;
}

interface ToolInvocationPending extends ToolInvocationBase {
  state: "partial-call" | "call";
  args?: unknown;
}

interface ToolInvocationResult extends ToolInvocationBase {
  state: "result";
  args: unknown;
  result: unknown;
}

type ToolInvocation = ToolInvocationPending | ToolInvocationResult;

// Extended message type with tool invocations
interface ChatUIMessage extends UIMessage {
  content?: string; // AI SDK v6 can use content instead of parts
  toolInvocations?: ToolInvocation[];
}

/**
 * Type guard to check if a tool invocation has completed with a result
 */
function isToolInvocationResult(
  invocation: ToolInvocation
): invocation is ToolInvocationResult {
  return invocation.state === "result";
}

/**
 * Type guard to check if a tool result is a draft reply
 */
function isDraftReplyResult(result: unknown): result is DraftReplyResult {
  return (
    typeof result === "object" &&
    result !== null &&
    "status" in result &&
    (result as DraftReplyResult).status === "ready_for_approval"
  );
}

/**
 * Type guard to check if a tool result is business stats
 */
function isBusinessStatsResult(
  result: unknown
): result is GetBusinessStatsResult {
  return (
    typeof result === "object" &&
    result !== null &&
    "success" in result &&
    "averageRating" in result &&
    "totalReviews" in result
  );
}

// ==================== TOOL RESULT COMPONENTS ====================

interface DraftReplyToolResultProps {
  result: DraftReplyResult;
  onApprove: () => void;
  onReject: () => void;
}

function DraftReplyToolResult({
  result,
  onApprove,
  onReject,
}: DraftReplyToolResultProps) {
  return (
    <ReviewReplyCard data={result} onApprove={onApprove} onReject={onReject} />
  );
}

interface BusinessStatsToolResultProps {
  result: GetBusinessStatsResult;
}

function BusinessStatsToolResult({ result }: BusinessStatsToolResultProps) {
  return (
    <Card className="bg-muted/50 p-3 text-xs">
      <div className="font-bold mb-1">Business Stats</div>
      <div>Rating: {result.averageRating} stars</div>
      <div>Reviews: {result.totalReviews}</div>
    </Card>
  );
}

interface ToolLoadingStateProps {
  toolName: string;
  toolCallId: string;
}

function ToolLoadingState({ toolName, toolCallId }: ToolLoadingStateProps) {
  return (
    <div
      key={toolCallId}
      className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 p-2 rounded"
    >
      <Loader2 className="h-3 w-3 animate-spin" />
      <span>Processing {toolName}...</span>
    </div>
  );
}

// ==================== MESSAGE COMPONENT ====================

interface ChatMessageProps {
  message: ChatUIMessage;
  onApproveReply: (reviewId: string) => void;
  onRejectReply: (reviewId: string) => void;
}

function ChatMessage({
  message,
  onApproveReply,
  onRejectReply,
}: ChatMessageProps) {
  const isUser = message.role === "user";

  // Get text content from message - handle both 'content' and 'parts' formats
  const textContent = (() => {
    // Check for direct content string first (AI SDK v6 format)
    if ("content" in message && typeof message.content === "string") {
      return message.content;
    }
    // Fall back to parts array
    if (message.parts && Array.isArray(message.parts)) {
      return message.parts
        .filter(
          (part): part is { type: "text"; text: string } => part.type === "text"
        )
        .map((part) => part.text)
        .join("");
    }
    return "";
  })();

  return (
    <div
      className={cn("flex gap-3", isUser ? "justify-end" : "justify-start")}
    >
      {!isUser && (
        <Avatar className="h-8 w-8 bg-primary/10">
          <AvatarFallback>
            <Bot className="h-4 w-4 text-primary" />
          </AvatarFallback>
        </Avatar>
      )}

      <div
        className={cn("flex flex-col gap-2 max-w-[85%]", isUser && "items-end")}
      >
        {textContent && (
          <div
            className={cn(
              "p-3 rounded-lg text-sm whitespace-pre-wrap",
              isUser ? "bg-primary text-primary-foreground" : "bg-muted"
            )}
          >
            {textContent}
          </div>
        )}

        {message.toolInvocations?.map((toolInvocation) => {
          const { toolName, toolCallId } = toolInvocation;

          // Loading state for tools that haven't completed
          if (!isToolInvocationResult(toolInvocation)) {
            return (
              <ToolLoadingState
                key={toolCallId}
                toolName={toolName}
                toolCallId={toolCallId}
              />
            );
          }

          const { result } = toolInvocation;

          // Handle draft_reply tool result
          if (toolName === "draft_reply" && isDraftReplyResult(result)) {
            return (
              <DraftReplyToolResult
                key={toolCallId}
                result={result}
                onApprove={() => onApproveReply(result.reviewId)}
                onReject={() => onRejectReply(result.reviewId)}
              />
            );
          }

          // Handle get_business_stats tool result
          if (
            toolName === "get_business_stats" &&
            isBusinessStatsResult(result)
          ) {
            return <BusinessStatsToolResult key={toolCallId} result={result} />;
          }

          // Unknown tool - return null
          return null;
        })}
      </div>
    </div>
  );
}

// ==================== EMPTY STATE COMPONENT ====================

function EmptyState() {
  // Get time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="flex flex-col items-center justify-center h-full text-center py-12 text-muted-foreground">
      <Bot className="h-12 w-12 mb-4 opacity-50" />
      <p className="text-lg font-medium text-foreground">{getGreeting()}! 👋</p>
      <p className="mt-1">I'm your AI Business Manager.</p>
      <p className="text-sm mt-3 max-w-sm">
        Ask me about your reviews, business stats, or let me help you craft the perfect reply to a customer.
      </p>
    </div>
  );
}

// ==================== MAIN COMPONENT ====================

export function AgentInterface({
  locationId,
  chatId,
  className,
}: AgentInterfaceProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Create transport with body containing locationId and chatId
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          locationId,
          chatId,
        },
      }),
    [locationId, chatId]
  );

  const { messages, setMessages, sendMessage, status, error } = useChat({
    transport,
    onError: (err) => {
      console.error("Chat error:", err);
      toast.error(`Failed to send message: ${err.message}`);
    },
  });

  // Input state
  const inputRef = useRef<HTMLInputElement>(null);
  const isLoading = status === "streaming" || status === "submitted";

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Load chat history when chatId is provided
  useEffect(() => {
    if (!chatId) return;

    const loadHistory = async () => {
      try {
        const response = await fetch(`/api/chat?chatId=${chatId}`);
        const data = await response.json();

        if (data.messages && Array.isArray(data.messages)) {
          // Transform to UIMessage format expected by useChat
          const formattedMessages: ChatUIMessage[] = data.messages.map(
            (msg: { role: string; content: string }, index: number) => ({
              id: `history-${index}`,
              role: msg.role as UIMessage["role"],
              parts: [{ type: "text" as const, text: msg.content }],
            })
          );
          setMessages(formattedMessages);
        }
      } catch (err) {
        console.error("Failed to load chat history:", err);
        toast.error("Failed to load chat history");
      }
    };

    loadHistory();
  }, [chatId, setMessages]);

  // Handler for approving a drafted reply
  const handleApproveReply = useCallback((reviewId: string) => {
    console.log("Reply approved for review:", reviewId);
    toast.success("Reply approved");
    // TODO: Implement actual approval logic (e.g., API call to post the reply)
  }, []);

  // Handler for rejecting a drafted reply
  const handleRejectReply = useCallback((reviewId: string) => {
    console.log("Reply rejected for review:", reviewId);
    toast.info("Reply rejected");
    // TODO: Implement actual rejection logic
  }, []);

  // Handle form submission
  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const input = inputRef.current?.value.trim();
      if (!input || isLoading) return;

      // AI SDK v6: sendMessage accepts { text: string }
      sendMessage({ text: input });
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    },
    [sendMessage, isLoading]
  );

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {messages.length === 0 && <EmptyState />}

        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message as ChatUIMessage}
            onApproveReply={handleApproveReply}
            onRejectReply={handleRejectReply}
          />
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-muted-foreground text-sm ml-10">
            <Loader2 className="h-3 w-3 animate-spin" /> Thinking...
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t bg-background flex gap-2"
      >
        <Input
          ref={inputRef}
          placeholder="Ask me anything..."
          disabled={isLoading}
        />
        <Button type="submit" size="icon" disabled={isLoading}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
