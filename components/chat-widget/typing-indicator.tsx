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

      <div className="bg-ui-3 rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-1 py-0.5">
          <span
            className="w-2 h-2 rounded-full bg-ui-6 animate-pulse"
            style={{ animationDuration: "1s", animationDelay: "0ms" }}
          />
          <span
            className="w-2 h-2 rounded-full bg-ui-6 animate-pulse"
            style={{ animationDuration: "1s", animationDelay: "200ms" }}
          />
          <span
            className="w-2 h-2 rounded-full bg-ui-6 animate-pulse"
            style={{ animationDuration: "1s", animationDelay: "400ms" }}
          />
        </div>
        <p className="text-2xs text-ui-6 mt-1">{t("typing")}</p>
      </div>
    </div>
  );
}
