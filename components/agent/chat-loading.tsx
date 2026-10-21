"use client";

import React from "react";
import { useTranslations } from "next-intl";

/**
 * Typing indicator shown while the assistant writes its reply.
 */
export function ChatLoading(): React.JSX.Element {
  const t = useTranslations("overview_page");

  return (
    <div className="flex items-center gap-1.5 py-2" role="status">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          aria-hidden="true"
          style={{ animationDelay: `${delay}ms` }}
          className="size-1.5 rounded-full bg-zinc-500 animate-pulse motion-reduce:animate-none"
        />
      ))}
      <span className="sr-only">{t("ai_thinking")}</span>
    </div>
  );
}
