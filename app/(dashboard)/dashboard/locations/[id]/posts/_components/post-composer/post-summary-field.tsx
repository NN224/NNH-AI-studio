"use client";

import type React from "react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useTranslations } from "next-intl";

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
  const isOverLimit = charCount > 1500;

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
        maxLength={1500}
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
          {t("characters_count", { current: charCount, max: 1500 })}
        </span>
      </div>
    </div>
  );
}
