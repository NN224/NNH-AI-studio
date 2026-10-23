"use client";

import type React from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import type { PendingSuggestionItem } from "@/app/data/posts";

interface SuggestionChipsProps {
  suggestions: PendingSuggestionItem[];
  onApply: (suggestion: PendingSuggestionItem) => void;
}

export function SuggestionChips({
  suggestions,
  onApply,
}: SuggestionChipsProps): React.JSX.Element | null {
  const t = useTranslations("posts_tab");

  if (suggestions.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-amber-500/90">
        <Sparkles className="h-3.5 w-3.5" />
        <span>{t("suggestions_title")}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <Button
            key={suggestion.id}
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onApply(suggestion)}
            className="group gap-1.5"
          >
            <span className="max-w-[240px] truncate sm:max-w-xs text-start">
              {suggestion.content}
            </span>
            <span className="shrink-0 font-medium text-amber-500 group-hover:underline">
              • {t("use_this_text")}
            </span>
          </Button>
        ))}
      </div>
    </div>
  );
}
