"use client";

import React from "react";
import { Bot } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useTranslations } from "next-intl";

/**
 * Typing Indicator - Shows when AI is generating a response
 */
export function ChatLoading(): React.JSX.Element {
  const t = useTranslations("overview_page");

  return (
    <div className="flex w-full justify-start">
      <div className="flex gap-3 items-start">
        <Avatar className="size-8 shrink-0">
          <AvatarFallback className="bg-zinc-800">
            <Bot className="size-4 text-white/70" />
          </AvatarFallback>
        </Avatar>

        <div
          dir="auto"
          className="flex items-center gap-3 px-4 py-3 rounded-2xl rounded-ss-none bg-card backdrop-blur-md border border-border shadow-lg"
        >
          <div className="flex gap-1.5">
            <div className="size-1.5 rounded-full bg-brand animate-bounce [animation-delay:0ms] [animation-duration:1s]" />
            <div className="size-1.5 rounded-full bg-brand animate-bounce [animation-delay:200ms] [animation-duration:1s]" />
            <div className="size-1.5 rounded-full bg-brand animate-bounce [animation-delay:400ms] [animation-duration:1s]" />
          </div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground ms-1">
            {t("ai_thinking")}
          </span>
        </div>
      </div>
    </div>
  );
}
