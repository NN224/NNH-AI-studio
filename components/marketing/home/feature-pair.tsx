"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

// Same example venues as the hero phone, so the page tells one story.
const POSTS = [
  { venue: "restaurant", kind: "offer", thumb: "from-orange-600 via-red-700" },
  { venue: "nightclub", kind: "event", thumb: "from-violet-600 via-indigo-800" },
  { venue: "cafe", kind: "update", thumb: "from-amber-700 via-stone-700" },
] as const;

const RANKS = [
  { key: "first", reviews: 1770, rating: 4.4 },
  { key: "second", reviews: 1177, rating: 4.3 },
  { key: "third", reviews: 679, rating: 3.9 },
  { key: "you", reviews: 439, rating: 4.7 },
] as const;
const MAX_REVIEWS = RANKS[0].reviews;

function Card({
  title,
  body,
  children,
  footer,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}): React.JSX.Element {
  return (
    <article className="flex flex-col rounded-3xl border border-white/[0.06] bg-zinc-900/40 p-6 text-start md:p-8">
      <h2 className="text-2xl font-semibold leading-snug text-white text-balance">{title}</h2>
      <p className="mt-3 text-base leading-7 text-zinc-400">{body}</p>
      <div className="mt-6 flex-1">{children}</div>
      {footer}
    </article>
  );
}

/** Posts and the neighbour comparison, side by side instead of two more alternating rows. */
export function FeaturePair(): React.JSX.Element {
  const tp = useTranslations("home_story.posts");
  const tc = useTranslations("home_story.compare");
  const tv = useTranslations("landing_v2.scene.venues");

  return (
    <section className="relative z-10 py-16 md:py-24">
      <div className="mx-auto grid max-w-6xl gap-6 px-6 lg:grid-cols-2">
        <Card title={tp("title")} body={tp("body")}>
          <div className="space-y-3">
            {POSTS.map((post) => (
              <div key={post.venue} className="flex items-center gap-3 rounded-2xl bg-[#18191b] p-3">
                <div
                  className={`flex size-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${post.thumb} to-zinc-900`}
                  aria-hidden="true"
                >
                  <Sparkles className="size-5 text-white/80" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-zinc-500">
                    {tp(`kind_${post.kind}`)} · {tv(`${post.venue}.name`)}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-sm font-medium text-zinc-100">{tv(`${post.venue}.post_title`)}</p>
                  <p className="mt-0.5 text-xs text-zinc-400">{tv(`${post.venue}.post_schedule`)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title={tc("title")}
          body={tc("body")}
          footer={
            <a
              href="#venue-check"
              className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {tc("cta")}
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </a>
          }
        >
          <div className="rounded-2xl bg-[#18191b] p-5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm text-zinc-300">{tc("rank_line")}</p>
              <p className="text-3xl font-bold text-white">
                #6<span className="text-base font-medium text-zinc-500"> / 17</span>
              </p>
            </div>
            <ul className="mt-5 space-y-3">
              {RANKS.map((row) => {
                const you = row.key === "you";
                return (
                  <li key={row.key} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-xs">
                    <span className={cn(you ? "font-semibold text-white" : "text-zinc-400")}>{tc(`rows.${row.key}`)}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-zinc-800">
                      <span
                        className={cn("block h-full rounded-full", you ? "bg-primary" : "bg-zinc-500")}
                        style={{ width: `${(row.reviews / MAX_REVIEWS) * 100}%` }}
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
        </Card>
      </div>
    </section>
  );
}
