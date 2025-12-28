// components/chat/agent-interface.tsx
"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";
import { Send, Loader2, Bot, User, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ReviewReplyCard } from "./review-reply-card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // ✅ FIX 1: Simplified useChat hook (No Custom Transport)
  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    status,
    error,
    setMessages,
    isLoading // Use the hook's native isLoading
  } = useChat({
    api: "/api/chat",
    // ✅ FIX 2: Pass context directly in body
    body: {
      locationId,
      chatId,
    },
    onError: (err) => {
      console.error("Chat error:", err);
      toast.error("Failed to send message: " + err.message);
    },
  });

  // Auto-scroll logic
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Load history logic
  useEffect(() => {
    if (chatId) {
      fetch(`/api/chat?chatId=${chatId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.messages && Array.isArray(data.messages)) {
            setMessages(data.messages);
          }
        })
        .catch((err) => console.error("Failed to load history:", err));
    }
  }, [chatId, setMessages]);

  return (
    <div className={cn("flex flex-col h-full", className)}>
      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12 text-muted-foreground">
            <Bot className="h-12 w-12 mb-4 opacity-50" />
            <p>I am your AI Business Manager.</p>
            <p className="text-sm">Ready to help with reviews and insights.</p>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={cn("flex gap-3", m.role === "user" ? "justify-end" : "justify-start")}>
            {m.role !== "user" && (
              <Avatar className="h-8 w-8 bg-primary/10">
                <AvatarFallback><Bot className="h-4 w-4 text-primary" /></AvatarFallback>
              </Avatar>
            )}
            
            <div className={cn("flex flex-col gap-2 max-w-[85%]", m.role === "user" && "items-end")}>
              {m.content && (
                <div className={cn(
                  "p-3 rounded-lg text-sm whitespace-pre-wrap",
                  m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                )}>
                  {m.content}
                </div>
              )}

              {/* ✅ FIX 3: Robust Tool UI Rendering */}
              {m.toolInvocations?.map((toolInvocation) => {
                const { toolName, toolCallId, state } = toolInvocation;

                // 1. Loading State
                if (state !== 'result') {
                  return (
                    <div key={toolCallId} className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 p-2 rounded">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>Processing {toolName}...</span>
                    </div>
                  );
                }

                // 2. Result State
                if (toolName === 'draft_reply') {
                  return (
                    <ReviewReplyCard 
                      key={toolCallId} 
                      data={toolInvocation.result} 
                      onApprove={() => console.log("Approved")} // Link to action later
                      onReject={() => console.log("Rejected")} 
                    />
                  );
                }

                if (toolName === 'get_business_stats') {
                   const stats = toolInvocation.result;
                   return (
                     <Card key={toolCallId} className="bg-muted/50 p-3 text-xs">
                        <div className="font-bold mb-1">Business Stats</div>
                        <div>Rating: {stats.averageRating} ⭐</div>
                        <div>Reviews: {stats.totalReviews}</div>
                     </Card>
                   )
                }

                return null;
              })}
            </div>
          </div>
        ))}
        
        {isLoading && (
           <div className="flex items-center gap-2 text-muted-foreground text-sm ml-10">
             <Loader2 className="h-3 w-3 animate-spin" /> Thinking...
           </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t bg-background flex gap-2">
        <Input 
          value={input} 
          onChange={handleInputChange} 
          placeholder="Ask me anything..." 
          disabled={isLoading}
        />
        <Button type="submit" size="icon" disabled={isLoading || !input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
