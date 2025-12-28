// components/agent/agent-interface.tsx
"use client";

import { useChat, type UIMessage } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
import { Send, Loader2, Bot, User, Check, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

interface AgentInterfaceProps {
  locationId?: string;
  chatId?: string;
  className?: string;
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
  } = useChat({
    transport,
    onError: (error: Error) => {
      console.error("Chat error:", error);
      toast.error("Failed to send message. Please try again.");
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

  // Auto-scroll to bottom when new messages arrive or when loading
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  return (
    <div className={cn("flex flex-col h-full bg-background", className)}>
      {/* Messages Area */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-4"
        ref={scrollRef}
      >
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
          </div>
        )}

        {messages.map((message: UIMessage) => {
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
                <Avatar className="h-8 w-8 shrink-0">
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
                {/* Message Content */}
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
                      {message.parts
                        .filter((part) => part.type === "text")
                        .map((part) => (part.type === "text" ? part.text : ""))
                        .join("")}
                    </div>
                  </CardContent>
                </Card>

                {/* Tool Invocations - Generative UI */}
                {message.parts
                  .filter((part) => part.type.startsWith("tool-") || part.type === "dynamic-tool")
                  .length > 0 && (
                    <div className="space-y-2 mt-2 w-full">
                        {message.parts
                          .filter((part) => part.type.startsWith("tool-") || part.type === "dynamic-tool")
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

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex gap-3 justify-start">
            <Avatar className="h-8 w-8 shrink-0">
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

      {/* Input Area */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t bg-background"
      >
        <div className="flex items-end gap-2">
          <Input
            value={input}
            onChange={handleInputChange}
            placeholder="Ask your AI manager..."
            disabled={isLoading}
            className="flex-1"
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

