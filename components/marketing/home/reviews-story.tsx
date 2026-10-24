"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Stars, StoryRow, VisualFrame } from "./story-row";

// Reviewer content stays in the language the customer wrote it in; the reply matches it.
const REVIEWS = [
  { key: "a", stars: 5, published: true },
  { key: "b", stars: 4, published: false },
] as const;

export function ReviewsStory(): React.JSX.Element {
  const t = useTranslations("home_story.reviews");

  return (
    <StoryRow
      id="how-it-works"
      raised
      title={t("title")}
      body={t("body")}
      points={[t("point_1"), t("point_2"), t("point_3")]}
      visual={
        <VisualFrame>
          <div className="space-y-3">
            {REVIEWS.map((review) => (
              <article
                key={review.key}
                className="rounded-2xl bg-ui-2 p-4 text-start"
              >
                <header className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ui-4 text-xs font-semibold text-ui-12">
                    {t(`items.${review.key}.name`).charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-medium text-ui-10"
                      dir="auto"
                    >
                      {t(`items.${review.key}.name`)}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <Stars count={review.stars} />
                      <span className="text-caption text-ui-6">
                        {t(`items.${review.key}.when`)}
                      </span>
                    </div>
                  </div>
                </header>
                <p className="mt-3 text-sm leading-6 text-ui-8" dir="auto">
                  {t(`items.${review.key}.text`)}
                </p>
                <div className="mt-3 rounded-xl border-s-2 border-ui-5 bg-ui-2/80 p-3">
                  <div className="flex items-center justify-between gap-2 text-caption">
                    <span className="font-medium text-ui-8">
                      {t("owner_reply")}
                    </span>
                    {review.published ? (
                      <span className="flex items-center gap-1 text-success">
                        <Check className="size-3" aria-hidden="true" />
                        {t("published")}
                      </span>
                    ) : (
                      <span className="text-ui-6">{t("draft")}</span>
                    )}
                  </div>
                  <p
                    className="mt-1.5 text-[13px] leading-6 text-ui-7"
                    dir="auto"
                  >
                    {t(`items.${review.key}.reply`)}
                  </p>
                  {!review.published && (
                    <div className="mt-3 flex justify-end gap-2">
                      <span className="rounded-lg px-3 py-1.5 text-xs text-ui-7">
                        {t("edit")}
                      </span>
                      <Button
                        size="sm"
                        tabIndex={-1}
                        className="pointer-events-none"
                      >
                        {t("approve")}
                      </Button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </VisualFrame>
      }
    />
  );
}
