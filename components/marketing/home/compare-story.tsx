"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { StoryRow, VisualFrame } from "./story-row";

const ROWS = [
  { key: "first", reviews: 1770, rating: 4.4 },
  { key: "second", reviews: 1177, rating: 4.3 },
  { key: "third", reviews: 679, rating: 3.9 },
  { key: "you", reviews: 439, rating: 4.7 },
] as const;
const MAX = ROWS[0].reviews;

export function CompareStory(): React.JSX.Element {
  const t = useTranslations("home_story.compare");

  return (
    <StoryRow
      flip
      title={t("title")}
      body={t("body")}
      points={[t("point_1"), t("point_2"), t("point_3")]}
      footer={
        <a
          href="#venue-check"
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {t("cta")}
          <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </a>
      }
      visual={
        <VisualFrame caption={t("caption")}>
          <div className="rounded-2xl bg-[#18191b] p-5 text-start">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm text-zinc-300">{t("rank_line")}</p>
              <p className="text-3xl font-bold text-white">
                #6<span className="text-base font-medium text-zinc-500"> / 17</span>
              </p>
            </div>
            <ul className="mt-5 space-y-3">
              {ROWS.map((row) => {
                const you = row.key === "you";
                return (
                  <li key={row.key} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-xs">
                    <span className={cn(you ? "font-semibold text-white" : "text-zinc-400")}>{t(`rows.${row.key}`)}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-zinc-800">
                      <span
                        className={cn("block h-full rounded-full", you ? "bg-primary" : "bg-zinc-500")}
                        style={{ width: `${(row.reviews / MAX) * 100}%` }}
                      />
                    </span>
                    <span className={cn("tabular-nums", you ? "text-white" : "text-zinc-400")}>
                      {row.reviews.toLocaleString("en")} · {row.rating.toFixed(1)}★
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </VisualFrame>
      }
    />
  );
}
