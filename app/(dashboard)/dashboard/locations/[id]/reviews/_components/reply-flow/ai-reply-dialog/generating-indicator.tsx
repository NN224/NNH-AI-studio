"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";

export function GeneratingIndicator(): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
    <Card size="compact" className="flex-row items-center gap-3">
      <div className="flex gap-1">
        {[0, 150, 300].map((delay) => (
          <div
            key={delay}
            className="h-2 w-2 animate-pulse rounded-full bg-muted-foreground"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {t("ai_crafting_response")}
      </p>
    </Card>
  );
}
