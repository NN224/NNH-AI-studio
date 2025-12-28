// components/chat/agent-interface.tsx
"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
import { Send, Loader2, Bot, User, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ReviewReplyCard } from "./review-reply-card";
import { cn } from "@/lib/utils";

interface AgentInterfaceProps {
  locationId?: string;
  chatId?: string;
  className?: string;
}

/**
 * AI Co-Pilot Chat Interface
 * 
 * Features:
 * - Streaming responses
 * - Tool invocations (reviews, draft replies, sync)
 * - Message history
 * - Brand DNA context awareness
 */
export function AgentInterface({
  locationId,
  chatId,
  className,
}: AgentInterfaceProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  
  const transport = new DefaultChatTransport({
    api: "/api/chat",
    body: {
      locationId,
      chatId,
    },
  });
  
  const {
    messages,
    sendMessage,
    status,
    error,
    setMessages,
  } = useChat({
    transport,
    onError: (error: Error) => {
      console.error("Chat error:", error);
    },
  });

  const isLoading = status === "streaming" || status === "submitted";
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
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

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Load chat history if chatId is provided
  useEffect(() => {
    if (chatId) {
      fetch(`/api/chat?chatId=${chatId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.messages && Array.isArray(data.messages)) {
            // Convert database messages to AI SDK format
            const formattedMessages = data.messages.map((msg: any) => ({
              id: msg.id,
              role: msg.role,
              content: msg.content,
            }));
            setMessages(formattedMessages);
          }
        })
        .catch((err) => {
          console.error("Failed to load chat history:", err);
        });
    }
  }, [chatId, setMessages]);

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto" ref={scrollRef}>
        <div className="p-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <div className="rounded-full bg-primary/10 p-4 mb-4">
                <Bot className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">
                AI Business Manager
              </h3>
              <p className="text-sm text-muted-foreground max-w-md">
                Ask me anything about your business reviews, analytics, or get
                help managing your Google Business Profile.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleInputChange({
                      target: { value: "ما هي آخر المراجعات؟" },
                    } as any);
                  }}
                  className="text-xs"
                >
                  ما هي آخر المراجعات؟
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleInputChange({
                      target: { value: "Show me review statistics" },
                    } as any);
                  }}
                  className="text-xs"
                >
                  Show me review statistics
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleInputChange({
                      target: { value: "Help me reply to a review" },
                    } as any);
                  }}
                  className="text-xs"
                >
                  Help me reply to a review
                </Button>
              </div>
            </div>
          )}

          {messages.map((message: any) => {
            // Skip system messages in UI
            if (message.role === "system") return null;

            const isUser = message.role === "user";

            return (
              <div
                key={message.id}
                className={cn(
                  "flex gap-3",
                  isUser ? "justify-end" : "justify-start"
                )}
              >
                {!isUser && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10">
                      <Bot className="h-4 w-4 text-primary" />
                    </AvatarFallback>
                  </Avatar>
                )}

                <div
                  className={cn(
                    "flex flex-col gap-2 max-w-[80%]",
                    isUser && "items-end"
                  )}
                >
                  <Card
                    className={cn(
                      "p-3",
                      isUser
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    )}
                  >
                    <CardContent className="p-0">
                      <div className="whitespace-pre-wrap text-sm">
                        {message.content}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Tool Invocations */}
                  {message.toolInvocations &&
                    message.toolInvocations.length > 0 && (
                      <div className="space-y-2 mt-2">
                        {message.toolInvocations.map((toolInvocation: any) => {
                          const { toolName, toolCallId, state } = toolInvocation;

                          // Show loading state
                          if (state === "call" || state === "partial-call") {
                            return (
                              <Card
                                key={toolCallId}
                                className="p-3 bg-muted/50 border-dashed"
                              >
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  <span>
                                    {toolName === "get_reviews_summary" &&
                                      "Fetching reviews..."}
                                    {toolName === "draft_reply" &&
                                      "Drafting reply..."}
                                    {toolName === "trigger_sync" &&
                                      "Starting sync..."}
                                  </span>
                                </div>
                              </Card>
                            );
                          }

                          // Show result
                          if (state === "result") {
                            // Draft Reply Tool - Show approval card
                            if (toolName === "draft_reply") {
                              const result = toolInvocation.result as {
                                reviewId: string;
                                draftText: string;
                                rationale: string;
                                status: string;
                              };

                              return (
                                <ReviewReplyCard
                                  key={toolCallId}
                                  data={result}
                                  onApprove={() => {
                                    // Optionally refresh messages or show success
                                  }}
                                  onReject={() => {
                                    // Optionally remove the card or show feedback
                                  }}
                                />
                              );
                            }

                            // Reviews Summary Tool - Show formatted data
                            if (toolName === "get_reviews_summary") {
                              const result = toolInvocation.result as {
                                success: boolean;
                                reviews?: Array<{
                                  id: string;
                                  reviewerName: string;
                                  rating: number;
                                  comment: string;
                                  isReplied: boolean;
                                }>;
                                stats?: {
                                  total: number;
                                  averageRating: number;
                                  repliedCount: number;
                                  pendingCount: number;
                                  negativeCount: number;
                                };
                              };

                              if (result.success && result.stats) {
                                return (
                                  <Card
                                    key={toolCallId}
                                    className="p-3 bg-muted/50"
                                  >
                                    <div className="space-y-2 text-sm">
                                      <div className="font-semibold">
                                        Review Statistics
                                      </div>
                                      <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div>
                                          <span className="text-muted-foreground">
                                            Total:
                                          </span>{" "}
                                          {result.stats.total}
                                        </div>
                                        <div>
                                          <span className="text-muted-foreground">
                                            Avg Rating:
                                          </span>{" "}
                                          {result.stats.averageRating.toFixed(1)}
                                        </div>
                                        <div>
                                          <span className="text-muted-foreground">
                                            Replied:
                                          </span>{" "}
                                          {result.stats.repliedCount}
                                        </div>
                                        <div>
                                          <span className="text-muted-foreground">
                                            Pending:
                                          </span>{" "}
                                          {result.stats.pendingCount}
                                        </div>
                                      </div>
                                    </div>
                                  </Card>
                                );
                              }
                            }

                            // Sync Tool - Show status
                            if (toolName === "trigger_sync") {
                              const result = toolInvocation.result as {
                                status: string;
                                message: string;
                              };

                              return (
                                <Card
                                  key={toolCallId}
                                  className="p-3 bg-muted/50 border-green-500/20"
                                >
                                  <div className="flex items-center gap-2 text-sm">
                                    <Sparkles className="h-4 w-4 text-green-500" />
                                    <span>{result.message}</span>
                                  </div>
                                </Card>
                              );
                            }
                          }

                          return null;
                        })}
                      </div>
                    )}
                </div>

                {isUser && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary">
                      <User className="h-4 w-4 text-primary-foreground" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            );
          })}

          {/* Loading indicator */}
          {isLoading && (
            <div className="flex gap-3 justify-start">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary/10">
                  <Bot className="h-4 w-4 text-primary" />
                </AvatarFallback>
              </Avatar>
              <Card className="p-3 bg-muted">
                <CardContent className="p-0">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Thinking...</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Error message */}
          {error && (
            <Card className="p-3 bg-destructive/10 border-destructive/20">
              <CardContent className="p-0">
                <div className="text-sm text-destructive">
                  {error.message || "An error occurred. Please try again."}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t bg-background"
      >
        <div className="flex items-center gap-2">
          <Input
            value={input}
            onChange={handleInputChange}
            placeholder="Ask your AI manager..."
            disabled={isLoading}
            className="flex-1"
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
    </div>
  );
}

