"use client";

import { Bot } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useTranslations } from "next-intl";

/**
 * Typing Indicator - Shows when AI is generating a response
 */
export function ChatLoading() {
  const t = useTranslations("overview_page");

  return (
    <div className="flex w-full justify-start">
      <div className="flex gap-3 items-start">
        <Avatar className="h-8 w-8 shrink-0">
          <AvatarFallback className="bg-zinc-800">
            <Bot className="h-4 w-4 text-white/70" />
          </AvatarFallback>
        </Avatar>

        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-muted">
          <div className="flex gap-1">
            <div
              className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce"
              style={{ animationDelay: "0ms", animationDuration: "1.4s" }}
            />
            <div
              className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce"
              style={{ animationDelay: "200ms", animationDuration: "1.4s" }}
            />
            <div
              className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce"
              style={{ animationDelay: "400ms", animationDuration: "1.4s" }}
            />
          </div>
          <span className="text-xs text-muted-foreground ml-1">
            {t("ai_thinking")}
          </span>
        </div>
      </div>
    </div>
  );
}
