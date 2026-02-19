"use client";

import React from "react";
import { useWidget } from "./widget-provider";
import { ChatHeader } from "./chat-header";
import { ChatMessages } from "./chat-messages";
import { ChatInput } from "./chat-input";
import { QuickActions } from "./quick-actions";
import { HandoffPrompt } from "./handoff-prompt";
import { ContactOptions } from "./contact-options";
import { useWidgetChat } from "@/hooks/use-widget-chat";
import { cn } from "@/lib/utils";

export function ChatWindow(): React.JSX.Element | null {
  const { isOpen } = useWidget();
  const chat = useWidgetChat();

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        "fixed bottom-24 right-6 z-50",
        "w-[360px] max-w-[calc(100vw-48px)]",
        "h-[500px] max-h-[calc(100vh-120px)]",
        "bg-zinc-950 border border-orange-500 rounded-2xl",
        "shadow-2xl shadow-black/50",
        "flex flex-col overflow-hidden",
        "animate-in slide-in-from-bottom-4 fade-in-0 duration-200",
      )}
    >
      {/* Header */}
      <ChatHeader />

      {/* Messages Area */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {chat.messages.length === 0 ? (
          <QuickActions locale={chat.locale} onActionClick={chat.sendMessage} />
        ) : (
          <ChatMessages
            messages={chat.messages}
            isLoading={chat.isLoading}
            locale={chat.locale}
          />
        )}
      </div>

      {/* Contact Options (WhatsApp / Form) */}
      {chat.showContactOptions && (
        <ContactOptions
          onWhatsAppClick={chat.openWhatsApp}
          onFormClick={chat.openHandoff}
        />
      )}

      {/* Input Area */}
      <ChatInput
        value={chat.input}
        onChange={chat.setInput}
        onSend={() => chat.sendMessage(chat.input)}
        isLoading={chat.isLoading}
        locale={chat.locale}
      />

      {/* Handoff Modal */}
      {chat.isHandoffOpen && (
        <HandoffPrompt
          locale={chat.locale}
          onClose={chat.closeHandoff}
          onSubmit={chat.submitHandoff}
        />
      )}
    </div>
  );
}
