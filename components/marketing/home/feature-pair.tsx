"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// Same example venues as the hero phone, so the page tells one story.
const POSTS = [
  { venue: "restaurant", kind: "offer", thumb: "from-brand-600 via-danger-bg" },
  {
    venue: "nightclub",
    kind: "event",
    thumb: "from-violet-600 via-indigo-800",
  },
  { venue: "cafe", kind: "update", thumb: "from-warning-bg via-ui-4" },
] as const;

const RANKS = [
  { key: "first", reviews: 1770, rating: 4.4 },
  { key: "second", reviews: 1177, rating: 4.3 },
  { key: "third", reviews: 679, rating: 3.9 },
  { key: "you", reviews: 439, rating: 4.7 },
] as const;
const MAX_REVIEWS = RANKS[0].reviews;

function FeatureCard({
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
    <Card size="compact" className="p-6 text-start md:p-8">
      <h2 className="text-2xl font-semibold leading-snug text-ui-12 text-balance">
        {title}
      </h2>
      <p className="mt-3 text-base leading-7 text-ui-7">{body}</p>
      <div className="mt-6 flex-1">{children}</div>
      {footer}
    </Card>
  );
}

/** Posts and the neighbour comparison, side by side instead of two more alternating rows. */
export function FeaturePair(): React.JSX.Element {
  const tp = useTranslations("home_story.posts");
  const tc = useTranslations("home_story.compare");
  const tv = useTranslations("landing_v2.scene.venues");

  return (
    <section className="relative z-10 py-16 md:py-20">
      <div className="mx-auto grid max-w-7xl gap-6 px-6 lg:px-10 lg:grid-cols-2">
        <FeatureCard title={tp("title")} body={tp("body")}>
          <div className="space-y-3">
            {POSTS.map((post) => (
              <div
                key={post.venue}
                className="flex items-center gap-3 rounded-2xl bg-ui-2 p-3"
              >
                <div
                  className={`flex size-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${post.thumb} to-ui-2`}
                  aria-hidden="true"
                >
                  <Sparkles className="size-5 text-ui-12/80" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-caption text-ui-6">
                    {tp(`kind_${post.kind}`)} · {tv(`${post.venue}.name`)}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-sm font-medium text-ui-10">
                    {tv(`${post.venue}.post_title`)}
                  </p>
                  <p className="mt-0.5 text-xs text-ui-7">
                    {tv(`${post.venue}.post_schedule`)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </FeatureCard>

        <FeatureCard
          title={tc("title")}
          body={tc("body")}
          footer={
            <Button
              asChild
              variant="default"
              size="lg"
              className="mt-6 w-fit rounded-xl"
            >
              <a href="#venue-check">
                {tc("cta")}
                <ArrowRight
                  className="size-4 rtl:rotate-180"
                  aria-hidden="true"
                />
              </a>
            </Button>
          }
        >
          <div className="rounded-2xl bg-ui-2 p-5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm text-ui-8">{tc("rank_line")}</p>
              <p className="text-3xl font-bold text-ui-12">
                #6<span className="text-base font-medium text-ui-6"> / 17</span>
              </p>
            </div>
            <ul className="mt-5 space-y-3">
              {RANKS.map((row) => {
                const you = row.key === "you";
                return (
                  <li
                    key={row.key}
                    className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-xs"
                  >
                    <span
                      className={cn(
                        you ? "font-semibold text-ui-12" : "text-ui-7",
                      )}
                    >
                      {tc(`rows.${row.key}`)}
                    </span>
                    <span className="h-2 overflow-hidden rounded-full bg-ui-3">
                      <span
                        className={cn(
                          "block h-full rounded-full",
                          you ? "bg-primary" : "bg-ui-6",
                        )}
                        style={{
                          width: `${(row.reviews / MAX_REVIEWS) * 100}%`,
                        }}
                      />
                    </span>
                    <span
                      className={cn(
                        "tabular-nums",
                        you ? "text-ui-12" : "text-ui-7",
                      )}
                    >
                      {row.reviews.toLocaleString("en")} ·{" "}
                      {row.rating.toFixed(1)}★
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </FeatureCard>
      </div>
    </section>
  );
}
