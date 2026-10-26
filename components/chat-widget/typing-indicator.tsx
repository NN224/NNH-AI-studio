"use client";

import React from "react";
import { useTranslations } from "next-intl";

interface TypingIndicatorProps {
  locale: "en" | "ar";
}

export function TypingIndicator(
  _props: TypingIndicatorProps,
): React.JSX.Element {
  const t = useTranslations("chatWidget");

  return (
    <div className="flex justify-start">
      <div className="rounded-lg border border-border bg-ui-1 px-3 py-2">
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
