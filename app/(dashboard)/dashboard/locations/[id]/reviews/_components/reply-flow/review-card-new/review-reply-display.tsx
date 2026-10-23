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
    <div className="mb-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/30 p-3">
      <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">
        {isDraft ? t("draft_reply") : t("your_reply")}
      </p>
      <p className="text-sm text-foreground">{reply}</p>
    </div>
  );
}
