"use client";

import { useMemo, useState } from "react";
import type { JSX } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  fillStarterTemplate,
  pickStarterTemplates,
  replyLanguageFor,
  reviewerFirstName,
} from "@/lib/reviews/starter-templates";
import type { ReviewCardReview } from "./review-card-helpers";

interface ReadyReplyBlockProps {
  review: ReviewCardReview;
  businessName?: string;
  /** Opens the reply dialog in manual mode with this text in the editor. */
  onUse: (review: ReviewCardReview, text: string) => void;
}

/** Best built-in starter for an unreplied review, with a way to cycle and use it. */
export function ReadyReplyBlock({
  review,
  businessName,
  onUse,
}: ReadyReplyBlockProps): JSX.Element | null {
  const t = useTranslations("review_card");
  const locale = useLocale();
  const [index, setIndex] = useState(0);
  const comment = review.comment;
  const starters = useMemo(
    () =>
      pickStarterTemplates(review.starRating, (comment ?? "").trim() !== ""),
    [review.starRating, comment],
  );
  const starter = starters[index % Math.max(starters.length, 1)];
  if (starter === undefined) return null;

  const text = fillStarterTemplate(
    starter.content[replyLanguageFor(comment, locale)],
    { firstName: reviewerFirstName(review.reviewerName), businessName },
  );

  return (
    <div
      className="mb-3 rounded-md bg-ui-2/50 p-3"
      onClick={(e) => e.stopPropagation()}
    >
      <p className="mb-1 text-xs text-muted-foreground">
        {t("ready_reply")} · {t("built_in")}
      </p>
      <p dir="auto" className="mb-2 line-clamp-3 text-sm">
        {text}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onUse(review, text)}
        >
          {t("use")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setIndex((i) => (i + 1) % starters.length)}
        >
          {t("another")}
        </Button>
      </div>
    </div>
  );
}
