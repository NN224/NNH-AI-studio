"use client";

import type React from "react";
import { useTranslations } from "next-intl";

export function GeneratingIndicator(): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
    <div className="rounded-xl border border-border bg-gradient-to-r from-blue-500/10 via-background to-brand-500/10 p-4">
      <div className="flex items-center gap-3">
        <div className="flex gap-1">
          <div
            className="h-2 w-2 animate-pulse rounded-full bg-blue-500"
            style={{ animationDelay: "0ms" }}
          />
          <div
            className="h-2 w-2 animate-pulse rounded-full bg-blue-500"
            style={{ animationDelay: "150ms" }}
          />
          <div
            className="h-2 w-2 animate-pulse rounded-full bg-blue-500"
            style={{ animationDelay: "300ms" }}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {t("ai_crafting_response")}
        </p>
      </div>
    </div>
  );
}
