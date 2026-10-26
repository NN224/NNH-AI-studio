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
      <div className="flex items-center justify-between">
        <Label htmlFor="post-summary" className="text-sm font-medium">
          {t("summary_label")}
        </Label>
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
      <Textarea
        id="post-summary"
        value={summary}
        onChange={(e) => onSummaryChange(e.target.value)}
        placeholder={t("summary_placeholder")}
        rows={4}
        dir="auto"
        maxLength={1500}
        className="resize-none focus-visible:ring-1"
      />
    </div>
  );
}
