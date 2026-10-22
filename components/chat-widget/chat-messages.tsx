"use client";

import React, { useEffect, useRef } from "react";
import { Bot, User } from "lucide-react";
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
  const isRTL = locale === "ar";

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  return (
    <div
      ref={scrollRef}
      className="flex-1 overflow-y-auto p-4 space-y-4"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} isRTL={isRTL} />
      ))}

      {isLoading && <TypingIndicator locale={locale} />}
    </div>
  );
}

// ==================== MESSAGE BUBBLE ====================

interface MessageBubbleProps {
  message: WidgetMessage;
  isRTL: boolean;
}

function MessageBubble({
  message,
  isRTL: _isRTL,
}: MessageBubbleProps): React.JSX.Element {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex gap-2", isUser ? "justify-end" : "justify-start")}>
      {/* Avatar (assistant only) */}
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
          <Bot className="w-4 h-4 text-primary" />
        </div>
      )}

      {/* Message Content */}
      <div
        className={cn(
          "max-w-[80%] px-3 py-2 rounded-2xl text-sm",
          isUser
            ? "bg-primary text-primary-foreground rounded-tr-sm"
            : "bg-zinc-800 text-zinc-100 rounded-tl-sm",
        )}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
      </div>

      {/* Avatar (user only) */}
      {isUser && (
        <div className="w-7 h-7 rounded-full bg-zinc-700 flex items-center justify-center shrink-0">
          <User className="w-4 h-4 text-zinc-300" />
        </div>
      )}
    </div>
  );
}
