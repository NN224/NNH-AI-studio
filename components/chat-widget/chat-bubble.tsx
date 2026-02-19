"use client";

import React from "react";
import { MessageCircle, X } from "lucide-react";
import { useWidget } from "./widget-provider";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

export function ChatBubble(): React.JSX.Element {
  const { isOpen, toggle } = useWidget();
  const t = useTranslations("chatWidget");

  return (
    <button
      onClick={toggle}
      className={cn(
        "fixed bottom-6 right-6 z-50",
        "w-14 h-14 rounded-full",
        "flex items-center justify-center",
        "shadow-lg transition-all duration-300",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        isOpen
          ? "bg-zinc-800 hover:bg-zinc-700 rotate-0"
          : "bg-primary hover:bg-primary/90",
      )}
      aria-label={isOpen ? t("close") : t("bubble_tooltip")}
      title={isOpen ? t("close") : t("bubble_tooltip")}
    >
      {isOpen ? (
        <X className="w-6 h-6 text-white" />
      ) : (
        <MessageCircle className="w-6 h-6 text-white" />
      )}

      {/* Pulse ring animation when closed */}
      {!isOpen && (
        <span className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
      )}
    </button>
  );
}
