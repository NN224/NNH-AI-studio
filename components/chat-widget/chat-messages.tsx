"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { TypingIndicator } from "./typing-indicator";
import type { WidgetMessage } from "@/hooks/use-widget-chat";

interface ChatMessagesProps {
  messages: WidgetMessage[];
  isLoading: boolean;
  locale: "en" | "ar";
}

export function ChatMessages({
  messages,
  isLoading,
  locale,
}: ChatMessagesProps): React.JSX.Element {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}

      {isLoading && <TypingIndicator locale={locale} />}
    </div>
  );
}

// ==================== MESSAGE BUBBLE ====================

function MessageBubble({
  message,
}: {
  message: WidgetMessage;
}): React.JSX.Element {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-lg px-3 py-2 text-sm leading-relaxed",
          isUser
            ? "bg-ui-12 text-ui-1"
            : "border border-border bg-ui-1 text-foreground",
        )}
      >
        <p dir="auto" className="whitespace-pre-wrap break-words">
          {message.content}
        </p>
      </div>
    </div>
  );
}
