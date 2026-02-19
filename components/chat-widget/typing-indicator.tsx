"use client";

import React from "react";
import { Bot } from "lucide-react";
import { useTranslations } from "next-intl";

interface TypingIndicatorProps {
  locale: "en" | "ar";
}

export function TypingIndicator({
  locale,
}: TypingIndicatorProps): React.JSX.Element {
  const t = useTranslations("chatWidget");
  const isRTL = locale === "ar";

  return (
    <div className="flex gap-2 justify-start" dir={isRTL ? "rtl" : "ltr"}>
      <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
        <Bot className="w-4 h-4 text-primary" />
      </div>

      <div className="bg-zinc-800 rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-1">
          <span
            className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce"
            style={{ animationDelay: "0ms" }}
          />
          <span
            className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce"
            style={{ animationDelay: "150ms" }}
          />
          <span
            className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce"
            style={{ animationDelay: "300ms" }}
          />
        </div>
        <p className="text-[10px] text-zinc-500 mt-1">{t("typing")}</p>
      </div>
    </div>
  );
}
