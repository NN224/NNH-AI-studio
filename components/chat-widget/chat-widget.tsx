"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { WidgetProvider } from "./widget-provider";
import { ChatBubble } from "./chat-bubble";
import { ChatWindow } from "./chat-window";

/**
 * ChatWidget Component
 *
 * A floating AI chatbot widget that appears on public and marketing pages.
 * Hidden on /dashboard and /onboarding routes.
 */
export function ChatWidget(): React.JSX.Element | null {
  const pathname = usePathname();

  if (
    pathname !== null &&
    pathname !== undefined &&
    (pathname.startsWith("/dashboard") || pathname.startsWith("/onboarding"))
  ) {
    return null;
  }

  return (
    <WidgetProvider>
      <ChatBubble />
      <ChatWindow />
    </WidgetProvider>
  );
}
