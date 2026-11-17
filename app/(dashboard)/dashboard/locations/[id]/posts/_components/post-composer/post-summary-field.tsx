"use client";

import type React from "react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useTranslations } from "next-intl";
import { GOOGLE_POST_MAX_CHARS } from "@/lib/posts/post-ai-helpers";

interface PostSummaryFieldProps {
  summary: string;
  onSummaryChange: (val: string) => void;
}

export function PostSummaryField({
  summary,
  onSummaryChange,
}: PostSummaryFieldProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const charCount = summary.length;
  const isOverLimit = charCount > GOOGLE_POST_MAX_CHARS;

  return (
    <div className="space-y-1.5">
      <Label htmlFor="post-summary" className="sr-only">
        {t("summary_label")}
      </Label>
      <Textarea
        id="post-summary"
        value={summary}
        onChange={(e) => onSummaryChange(e.target.value)}
        placeholder={t("summary_placeholder")}
        rows={6}
        dir="auto"
        maxLength={GOOGLE_POST_MAX_CHARS}
        className="min-h-44 text-base leading-relaxed resize-none focus-visible:ring-1"
      />
      <div className="flex justify-end">
        <span
          className={`text-xs ${
            isOverLimit
              ? "font-semibold text-destructive"
              : "text-muted-foreground"
          }`}
        >
          {t("characters_count", {
            current: charCount,
            max: GOOGLE_POST_MAX_CHARS,
          })}
        </span>
      </div>
    </div>
  );
}
