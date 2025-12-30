// components/agent/agent-interface.tsx
"use client";

import { useChat, type UIMessage } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
import { Send, Loader2, Bot, User, Check, Edit2, Copy, RefreshCw, ThumbsUp, ThumbsDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { EmptyChatState } from "@/app/(dashboard)/dashboard/agent/components/empty-chat-state";
import { ChatLoading } from "@/app/(dashboard)/dashboard/agent/components/chat-loading";
import { ApprovalDialog } from "./approval-dialog";
import { executeReplyToReview, executeCreatePost } from "@/lib/agent/actions";

interface AgentInterfaceProps {
  locationId?: string;
  chatId?: string;
  className?: string;
}

/**
 * Helper to extract text content from a UIMessage
 * Handles both 'parts' array and direct 'content' string
 */
function getMessageText(message: UIMessage): string {
  // First try parts array
  if (message.parts && Array.isArray(message.parts) && message.parts.length > 0) {
    const textParts = message.parts
      .filter((part) => part.type === "text" && "text" in part)
      .map((part) => (part as { type: "text"; text: string }).text)
      .join("");
    if (textParts) return textParts;
  }

  // Fallback to content property (for older API or loaded messages)
  const msgWithContent = message as unknown as { content?: string };
  if (msgWithContent.content && typeof msgWithContent.content === "string") {
    return msgWithContent.content;
  }

  return "";
}

/**
 * AI Co-Pilot Chat Interface Component
 *
 * Features:
 * - Streaming chat using useChat hook
 * - User messages (right aligned, blue background)
 * - Assistant messages (left aligned, gray background)
 * - Generative UI for tool invocations (draft_reply)
 * - Auto-scroll to bottom on new tokens
 * - Clean input area with send icon
 */
export function AgentInterface({
  locationId,
  chatId,
  className,
}: AgentInterfaceProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [input, setInput] = useState("");
  const [pendingApproval, setPendingApproval] = useState<{
    action: "reply_to_review" | "create_post";
    preview: string;
    data: {
      reviewId?: string;
      replyText?: string;
      locationId?: string;
      content?: string;
      callToAction?: string;
      usedDNA?: {
        tone: string;
        emojis: boolean;
        discount: boolean;
      };
    };
  } | null>(null);

  const transport = new DefaultChatTransport({
    api: "/api/chat",
    body: {
      locationId,
      chatId,
    },
  });

  const [initialMessagesLoaded, setInitialMessagesLoaded] = useState(false);

  const {
    messages,
    sendMessage,
    setMessages,
    status,
  } = useChat({
    transport,
    onError: (error: Error) => {
      console.error("[Agent Chat] Error:", error);
      toast.error("Failed to send message. Please try again.");
    },
    onFinish: async () => {
      // Track chat interaction when AI response is complete
      if (locationId) {
        try {
          const { trackInteractionAction } = await import("@/app/actions/analytics");

          await trackInteractionAction({
            chatId: chatId || "",
            locationId,
            interactionType: "chat",
            toolCallsUsed: [], // TODO: Extract actual tool calls
            satisfactionScore: 3, // Neutral until user provides feedback
            engagementLevel: "medium",
          });
        } catch (error) {
          console.error("Failed to track interaction:", error);
        }
      }
    },
  });

  // Load existing chat messages when chatId is provided
  useEffect(() => {
    async function loadChatMessages() {
      if (!chatId) {
        setInitialMessagesLoaded(true);
        return;
      }

      try {
        const response = await fetch(`/api/chat?chatId=${chatId}`);
        if (!response.ok) {
          throw new Error("Failed to load chat");
        }

        const data = await response.json();
        if (data.messages && data.messages.length > 0) {
          // Convert DB messages to UIMessage format
          const uiMessages: UIMessage[] = data.messages.map((msg: {
            id: string;
            role: string;
            content: string;
            createdAt: string;
          }) => ({
            id: msg.id,
            role: msg.role as "user" | "assistant",
            parts: [{ type: "text" as const, text: msg.content }],
            createdAt: new Date(msg.createdAt),
          }));
          setMessages(uiMessages);
        }
      } catch (error) {
        console.error("Failed to load chat messages:", error);
        toast.error("Failed to load chat history");
      } finally {
        setInitialMessagesLoaded(true);
      }
    }

    loadChatMessages();
  }, [chatId, setMessages]);

  const isLoading = status === "streaming" || status === "submitted";

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);

    // Auto-resize textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  };

  const handleSuggestedPrompt = (prompt: string) => {
    setInput(prompt);
    // Focus textarea after setting prompt
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 100);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    sendMessage({
      role: "user",
      parts: [{ type: "text", text: input }],
    });
    setInput("");
  };

  // Auto-scroll to bottom when new messages arrive or when loading
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Reset textarea height when input is cleared
  useEffect(() => {
    if (input === "" && textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [input]);

  // Check for approval requests in messages
  useEffect(() => {
    messages.forEach(msg => {
      if (msg.role === 'assistant') {
        const parts = msg.parts || [];
        parts.forEach(part => {
          if (part.type === 'tool-result' && 'output' in part && part.output) {
            const result = part.output as {
              requiresApproval?: boolean;
              action?: string;
              preview?: string;
              data?: Record<string, unknown>;
            };

            if (result?.requiresApproval && result.action && result.preview) {
              setPendingApproval({
                action: result.action as "reply_to_review" | "create_post",
                preview: result.preview,
                data: result.data || {}
              });
            }
          }
        });
      }
    });
  }, [messages]);

  const handleApprove = async (editedContent?: string) => {
    if (!pendingApproval) return;

    const { action, data } = pendingApproval;
    const startTime = Date.now();

    try {
      let conversionAction: string | undefined;

      if (action === "reply_to_review") {
        await executeReplyToReview({
          reviewId: data.reviewId as string,
          replyText: editedContent || data.replyText as string
        });
        toast.success("Reply posted successfully!");
        conversionAction = "reply_posted";
      } else if (action === "create_post") {
        await executeCreatePost({
          locationId: data.locationId as string,
          content: editedContent || data.content as string,
          callToAction: data.callToAction as string | undefined
        });
        toast.success("Post published successfully!");
        conversionAction = "post_created";
      }

      // Track the approval interaction
      const { trackInteractionAction } = await import("@/app/actions/analytics");
      await trackInteractionAction({
        chatId: chatId || "",
        locationId: locationId || "",
        interactionType: "approval",
        responseTime: Date.now() - startTime,
        approvalsRequested: 1,
        approvalsGranted: 1,
        conversionAction,
        satisfactionScore: 5, // Assume satisfied when approved
        engagementLevel: "high",
      });

    } catch (error) {
      toast.error("Failed to execute action. Please try again.");
      console.error("Action execution error:", error);

      // Track the rejection
      const { trackInteractionAction } = await import("@/app/actions/analytics");
      await trackInteractionAction({
        chatId: chatId || "",
        locationId: locationId || "",
        interactionType: "approval",
        approvalsRequested: 1,
        approvalsRejected: 1,
        satisfactionScore: 2, // Assume dissatisfied when error
        engagementLevel: "medium",
      });
    }

    setPendingApproval(null);
  };

  const handleReject = () => {
    setPendingApproval(null);
    toast.info("Action cancelled.");
  };

  return (
    <div className={cn("flex flex-col h-full bg-background", className)}>
      {/* Messages Area */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-4"
        ref={scrollRef}
      >
        {/* Loading state for existing chat */}
        {!initialMessagesLoaded && chatId && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Loading chat...</span>
          </div>
        )}

        {/* Empty state for new chat */}
        {messages.length === 0 && !isLoading && initialMessagesLoaded && (
          <EmptyChatState onSuggestedPrompt={handleSuggestedPrompt} />
        )}

        {messages.map((message: UIMessage) => {
          // Skip system messages in UI
          if (message.role === "system") return null;

          const isUser = message.role === "user";
          const messageText = getMessageText(message);

          // Check if message has tool parts (for tool invocations display)
          const hasToolParts = message.parts?.some(
            (part) => part.type.startsWith("tool-") || part.type === "dynamic-tool"
          );

          // Skip empty messages unless they have tool parts
          if (!messageText && !hasToolParts) return null;

          return (
            <div
              key={message.id}
              className={cn(
                "flex gap-3",
                isUser ? "justify-end" : "justify-start"
              )}
            >
              {!isUser && (
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-primary/10">
                    <Bot className="h-4 w-4 text-primary" />
                  </AvatarFallback>
                </Avatar>
              )}

              <div
                className={cn(
                  "flex flex-col gap-2 max-w-[80%] group",
                  isUser && "items-end"
                )}
              >
                {/* Message Content - Only render if there's text */}
                {messageText && (
                <div className="relative">
                  <Card
                    className={cn(
                      "p-3 shadow-sm",
                      isUser
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    )}
                  >
                    <CardContent className="p-0">
                      <div className="whitespace-pre-wrap text-sm">
                        {messageText}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Message Actions - Show on hover */}
                  <div className={cn(
                    "absolute top-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
                    isUser ? "right-full mr-2" : "left-full ml-2"
                  )}>
                    {/* Copy Button */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 hover:bg-muted"
                      onClick={() => {
                        navigator.clipboard.writeText(getMessageText(message));
                        toast.success("Copied to clipboard");
                      }}
                      title="Copy message"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>

                    {/* AI Message Actions */}
                    {!isUser && (
                      <>
                        {/* Regenerate Button */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 hover:bg-muted"
                          onClick={() => {
                            // TODO: Implement regenerate
                            toast.info("Regenerating response...");
                          }}
                          title="Regenerate response"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </Button>

                        {/* Thumbs Up */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 hover:bg-muted"
                          onClick={async () => {
                            // Track feedback
                            const { trackInteractionAction } = await import("@/app/actions/analytics");
                            await trackInteractionAction({
                              chatId: chatId || "",
                              locationId: locationId || "",
                              interactionType: "chat",
                              userFeedback: "thumbs_up",
                              satisfactionScore: 5,
                              engagementLevel: "medium",
                            });
                            toast.success("Thanks for your feedback!");
                          }}
                          title="Good response"
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                        </Button>

                        {/* Thumbs Down */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 hover:bg-muted"
                          onClick={async () => {
                            // Track feedback
                            const { trackInteractionAction } = await import("@/app/actions/analytics");
                            await trackInteractionAction({
                              chatId: chatId || "",
                              locationId: locationId || "",
                              interactionType: "chat",
                              userFeedback: "thumbs_down",
                              satisfactionScore: 1,
                              engagementLevel: "medium",
                            });
                            toast.info("Thanks for your feedback");
                          }}
                          title="Bad response"
                        >
                          <ThumbsDown className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}

                    {/* User Message Actions */}
                    {isUser && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:bg-muted"
                        onClick={() => {
                          setInput(getMessageText(message));
                          toast.info("Message copied to input");
                        }}
                        title="Edit message"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
                )}

                {/* Tool Invocations - Generative UI */}
                {message.parts?.filter((part) => part.type.startsWith("tool-") || part.type === "dynamic-tool")
                  .length > 0 && (
                    <div className="space-y-2 mt-2 w-full">
                        {message.parts
                          ?.filter((part) => part.type.startsWith("tool-") || part.type === "dynamic-tool")
                          .map((toolPart) => {
                            const toolInvocation = toolPart.type === "dynamic-tool" ? toolPart : null;
                            if (!toolInvocation) return null;
                        const { toolName, toolCallId, state } = toolInvocation;

                        // Show loading state
                        if (state === "input-streaming" || state === "input-available" || state === "approval-requested") {
                          return (
                            <Card
                              key={toolCallId}
                              className="p-3 bg-muted/50 border-dashed"
                            >
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>
                                  {toolName === "get_recent_reviews" &&
                                    "Fetching reviews..."}
                                  {toolName === "draft_reply" &&
                                    "Drafting reply..."}
                                  {toolName === "get_business_stats" &&
                                    "Calculating statistics..."}
                                </span>
                              </div>
                            </Card>
                          );
                        }

                        // Show result - Draft Reply Tool
                        if (state === "output-available" && "output" in toolPart && toolName === "draft_reply") {
                          const result = toolPart.output as {
                            reviewId: string;
                            draftText: string;
                            rationale: string;
                            status: string;
                          };

                          return (
                            <ReviewReplyApprovalCard
                              key={toolCallId}
                              reviewId={result.reviewId}
                              draftText={result.draftText}
                              rationale={result.rationale}
                            />
                          );
                        }

                        return null;
                      })}
                    </div>
                  )}
              </div>

              {isUser && (
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-primary">
                    <User className="h-4 w-4 text-primary-foreground" />
                  </AvatarFallback>
                </Avatar>
              )}
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isLoading && messages.length > 0 && <ChatLoading />}
      </div>

      {/* Input Area */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t bg-background"
      >
        <div className="flex items-end gap-2">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={handleInputChange}
            placeholder="Ask your AI manager..."
            disabled={isLoading}
            className="flex-1 min-h-[44px] max-h-[200px] resize-none"
            rows={1}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
          />
          <Button
            onClick={handleSubmit}
            disabled={isLoading || !input.trim()}
            size="icon"
            type="button"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </form>

      {/* Approval Dialog */}
      {pendingApproval && (
        <ApprovalDialog
          open={!!pendingApproval}
          onOpenChange={(open) => !open && setPendingApproval(null)}
          action={pendingApproval.action}
          preview={pendingApproval.preview}
          data={pendingApproval.data}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}
    </div>
  );
}

/**
 * Review Reply Approval Card Component
 *
 * Displays a special UI Card for draft_reply tool results.
 * Shows the draft text and provides "Approve & Send" and "Edit" buttons.
 */
function ReviewReplyApprovalCard({
  reviewId: _reviewId,
  draftText,
  rationale,
}: {
  reviewId: string;
  draftText: string;
  rationale: string;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(draftText);

  const handleApprove = () => {
    // Mock function - show toast for now
    toast.success("Reply approved and sent!", {
      description: "The reply has been posted to the review.",
    });
    // TODO: Integrate with postReply action
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    setEditedText(editedText.trim());
    setIsEditing(false);
    toast.success("Reply edited successfully");
  };

  const handleCancelEdit = () => {
    setEditedText(draftText);
    setIsEditing(false);
  };

  return (
    <Card className="border-primary/20 bg-primary/5 mt-2">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Review Reply Approval</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Draft Text */}
        {isEditing ? (
          <div className="space-y-2">
            <Textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="min-h-[100px] resize-none"
              placeholder="Edit the reply..."
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSaveEdit}>
                Save
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleCancelEdit}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-md bg-background p-3 border text-sm whitespace-pre-wrap">
            {editedText}
          </div>
        )}

        {/* Rationale */}
        {rationale && !isEditing && (
          <div className="rounded-md bg-muted/50 p-3 border border-dashed">
            <p className="text-xs font-medium text-muted-foreground mb-1">
              Why this reply fits your Brand DNA:
            </p>
            <p className="text-xs text-muted-foreground">{rationale}</p>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex items-center justify-between gap-2 pt-3 border-t">
        {!isEditing && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={handleEdit}
              className="gap-2"
            >
              <Edit2 className="h-4 w-4" />
              Edit
            </Button>
            <Button
              size="sm"
              onClick={handleApprove}
              className="gap-2"
            >
              <Check className="h-4 w-4" />
              Approve & Send
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}
