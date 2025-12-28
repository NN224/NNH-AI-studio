
"use client";
import { useChat, type UIMessage } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
import { Send, Loader2, Bot, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ReviewReplyCard } from "./review-reply-card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

// ==================== MAIN COMPONENT ====================

interface AgentInterfaceProps {
  locationId?: string;
  chatId?: string;
  className?: string;
}

export function AgentInterface({
  locationId,
  chatId,
  className,
}: AgentInterfaceProps) {
  // 1. Setup useChat Hook
  const { 
    messages, 
    sendMessage,
    status,
  } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: {
        locationId,
        chatId,
      },
    }),
    onError: (error: Error) => {
      console.error("Chat Error:", error);
      toast.error("Failed to send message. Please try again.");
    },
  });

  // Check if loading
  const isLoading = status === "streaming" || status === "submitted";

  // 2. Manage input state manually
  const [input, setInput] = useState("");

  // 3. Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  // 4. Handle form submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    
    sendMessage({ text: input });
    setInput("");
  };

  // 5. Auto-scroll Logic
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // 6. Load Chat History
  useEffect(() => {
    if (!chatId) return;
    // TODO: Implement chat history loading if needed
  }, [chatId]);

  return (
    <Card className={cn("flex flex-col h-[600px] w-full shadow-lg border-2", className)}>
      {/* Header */}
      <div className="p-4 border-b bg-muted/30 flex items-center gap-2">
        <Bot className="h-5 w-5 text-primary" />
        <span className="font-semibold">NNH AI Architect</span>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-hidden relative">
        <ScrollArea className="h-full p-4" ref={scrollRef}>
          <div className="flex flex-col gap-6 pb-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground opacity-50">
                <Bot className="h-16 w-16 mb-4" />
                <p className="text-lg">Good morning! 👋</p>
                <p className="text-sm">I'm ready to help with your reviews.</p>
              </div>
            )}

            {/* ✅ استخدام النوع UIMessage هنا يحل مشاكل content و toolInvocations */}
            {messages.map((m: UIMessage) => {
              // Extract text content from parts
              const textParts = m.parts.filter((part) => part.type === "text");
              const textContent = textParts
                .map((part) => (part.type === "text" ? part.text : ""))
                .join("");

              // Extract tool invocations from parts
              const toolParts = m.parts.filter(
                (part) => part.type.startsWith("tool-") || part.type === "dynamic-tool"
              );

              return (
                <div
                  key={m.id}
                  className={cn(
                    "flex w-full gap-3",
                    m.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {/* AI Avatar */}
                  {m.role !== "user" && (
                    <Avatar className="h-8 w-8 bg-primary/10 border mt-1">
                      <AvatarFallback><Bot className="h-4 w-4" /></AvatarFallback>
                    </Avatar>
                  )}

                  <div className="flex flex-col gap-2 max-w-[80%]">
                    {/* Text Content */}
                    {textContent && (
                      <div
                        className={cn(
                          "rounded-2xl px-4 py-3 text-sm shadow-sm whitespace-pre-wrap leading-relaxed",
                          m.role === "user"
                            ? "bg-primary text-primary-foreground rounded-tr-none"
                            : "bg-muted text-foreground rounded-tl-none"
                        )}
                      >
                        {textContent}
                      </div>
                    )}

                    {/* Tool Invocations Handling */}
                    {toolParts.map((toolPart) => {
                      // Handle dynamic tool parts
                      if (toolPart.type === "dynamic-tool") {
                        const toolCallId = toolPart.toolCallId;
                        const toolName = toolPart.toolName;

                        // 1. Draft Reply Tool
                        if (toolName === "draft_reply") {
                          if (toolPart.state === "output-available" && "output" in toolPart) {
                            const result = toolPart.output as {
                              status?: string;
                              reviewId?: string;
                              draftText?: string;
                              rationale?: string;
                            };
                            if (result?.status === "ready_for_approval" && result.reviewId && result.draftText && result.rationale) {
                              return (
                                <ReviewReplyCard
                                  key={toolCallId}
                                  data={{
                                    status: result.status,
                                    reviewId: result.reviewId,
                                    draftText: result.draftText,
                                    rationale: result.rationale,
                                  }}
                                  onApprove={() => toast.success("Reply approved!")}
                                  onReject={() => toast.info("Reply rejected")}
                                />
                              );
                            }
                          } else {
                            return (
                              <div
                                key={toolCallId}
                                className="bg-muted/50 p-2 rounded text-xs flex items-center gap-2"
                              >
                                <Loader2 className="h-3 w-3 animate-spin" /> Drafting reply...
                              </div>
                            );
                          }
                        }

                        // 2. Business Stats Tool
                        if (toolName === "get_business_stats") {
                          if (toolPart.state === "output-available" && "output" in toolPart) {
                            const result = toolPart.output as {
                              averageRating?: number;
                              totalReviews?: number;
                            };
                            return (
                              <Card key={toolCallId} className="p-3 bg-muted/50 text-xs">
                                <div className="font-bold">Business Stats</div>
                                <div>Rating: {result?.averageRating}</div>
                                <div>Total Reviews: {result?.totalReviews}</div>
                              </Card>
                            );
                          }
                        }
                      }

                      // Handle static tool parts (type: 'tool-{name}')
                      if (toolPart.type.startsWith("tool-")) {
                        const staticToolPart = toolPart as { toolCallId?: string };
                        const toolCallId = staticToolPart.toolCallId;
                        return (
                          <div
                            key={toolCallId || Math.random()}
                            className="bg-muted/50 p-2 rounded text-xs flex items-center gap-2"
                          >
                            <Loader2 className="h-3 w-3 animate-spin" /> Processing tool...
                          </div>
                        );
                      }

                      return null;
                    })}
                  </div>

                {/* User Avatar */}
                {m.role === "user" && (
                  <Avatar className="h-8 w-8 bg-muted border mt-1">
                    <AvatarFallback><User className="h-4 w-4" /></AvatarFallback>
                  </Avatar>
                )}
              </div>
              );
            })}

            {/* Loading Indicator */}
            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <div className="flex justify-start gap-3">
                 <Avatar className="h-8 w-8 bg-primary/10 border">
                    <AvatarFallback><Bot className="h-4 w-4" /></AvatarFallback>
                 </Avatar>
                 <div className="bg-muted rounded-2xl px-4 py-3 rounded-tl-none">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                 </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Input Area */}
      <div className="p-4 border-t bg-background">
        <form onSubmit={handleSubmit} className="flex w-full gap-2">
          <Input
            value={input}
            onChange={handleInputChange}
            placeholder="Ask me to draft a reply or check stats..."
            className="flex-1"
            disabled={isLoading}
          />
          <Button type="submit" disabled={isLoading || !input.trim()}>
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="sr-only">Send</span>
          </Button>
        </form>
      </div>
    </Card>
  );
}