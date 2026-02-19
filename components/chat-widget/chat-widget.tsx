"use client";

import React from "react";
import { WidgetProvider } from "./widget-provider";
import { ChatBubble } from "./chat-bubble";
import { ChatWindow } from "./chat-window";

/**
 * ChatWidget Component
 *
 * A floating AI chatbot widget that appears on all pages.
 * Provides support for visitors and logged-in users.
 *
 * Features:
 * - Floating bubble button in bottom-right corner
 * - Expandable chat window
 * - Bilingual support (English/Arabic)
 * - AI-powered responses using Gemini/Claude
 * - Human handoff when AI can't help
 */
export function ChatWidget(): React.JSX.Element {
  return (
    <WidgetProvider>
      <ChatBubble />
      <ChatWindow />
    </WidgetProvider>
  );
}
