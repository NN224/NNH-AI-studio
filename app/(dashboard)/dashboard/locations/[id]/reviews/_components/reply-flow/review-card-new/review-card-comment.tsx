"use client";

import type { JSX } from "react";
import { useTranslations } from "next-intl";

interface ReviewCardCommentProps {
  comment: string | null;
}

export function ReviewCardComment({
  comment,
}: ReviewCardCommentProps): JSX.Element {
  const t = useTranslations("review_card");

  return (
    <div className="mb-4">
      {comment !== null && comment !== "" ? (
        <p dir="auto" className="text-sm leading-relaxed text-foreground">
          {comment}
        </p>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          {t("no_comment")}
        </p>
      )}
    </div>
  );
}
