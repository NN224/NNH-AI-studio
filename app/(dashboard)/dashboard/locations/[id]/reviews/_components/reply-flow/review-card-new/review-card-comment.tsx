"use client";

import { useState } from "react";
import type { JSX } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { parseTranslatedComment } from "@/lib/reviews/parse-translated-comment";

interface ReviewCardCommentProps {
  comment: string | null;
  /** List layout: smaller, text cut to two lines. */
  compact?: boolean;
}

export function ReviewCardComment({
  comment,
  compact = false,
}: ReviewCardCommentProps): JSX.Element {
  const t = useTranslations("review_card");
  const [showOriginal, setShowOriginal] = useState(false);

  if (comment === null || comment === "") {
    return (
      <p
        className={cn(
          "text-sm italic text-muted-foreground",
          compact ? "mb-2" : "mb-4",
        )}
      >
        {t("no_comment")}
      </p>
    );
  }

  const { text, original } = parseTranslatedComment(comment);
  return (
    <div className={cn("space-y-1", compact ? "mb-2" : "mb-4")}>
      <p
        dir="auto"
        className={cn(
          compact
            ? "text-ui-8 text-xs line-clamp-2"
            : "text-sm leading-relaxed text-foreground",
        )}
      >
        {text}
      </p>
      {original !== null && (
        <>
          <p className="text-xs text-muted-foreground">
            {t("translated_by_google")} ·{" "}
            <Button
              type="button"
              variant="ghost"
              size="auto"
              className="text-xs text-muted-foreground underline underline-offset-2"
              onClick={(e) => {
                e.stopPropagation();
                setShowOriginal((v) => !v);
              }}
            >
              {showOriginal ? t("hide_original") : t("show_original")}
            </Button>
          </p>
          {showOriginal && (
            <p dir="auto" className="text-xs text-muted-foreground">
              {original}
            </p>
          )}
        </>
      )}
    </div>
  );
}
