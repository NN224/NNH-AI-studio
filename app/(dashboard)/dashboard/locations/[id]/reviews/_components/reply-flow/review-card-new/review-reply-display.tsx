"use client";

import type { JSX } from "react";
import { useTranslations } from "next-intl";

interface ReviewReplyDisplayProps {
  reply: string | null;
  isDraft: boolean;
}

export function ReviewReplyDisplay({
  reply,
  isDraft,
}: ReviewReplyDisplayProps): JSX.Element {
  const t = useTranslations("review_card");

  return (
    <div className="mb-4 rounded-lg bg-info-bg/10 dark:bg-info-bg/10 border border-info-border dark:border-info-border/30 p-3">
      <p className="text-xs font-medium text-info dark:text-info mb-1">
        {isDraft ? t("draft_reply") : t("your_reply")}
      </p>
      <p dir="auto" className="text-sm text-foreground">
        {reply}
      </p>
    </div>
  );
}
