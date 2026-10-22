"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
import { StoryRow, VisualFrame } from "./story-row";

// Same example venues as the hero phone, so the page tells one story.
const POSTS = [
  { venue: "restaurant", kind: "offer", thumb: "from-orange-600 via-red-700" },
  { venue: "nightclub", kind: "event", thumb: "from-violet-600 via-indigo-800" },
  { venue: "cafe", kind: "update", thumb: "from-amber-700 via-stone-700" },
] as const;

export function PostsStory(): React.JSX.Element {
  const t = useTranslations("home_story.posts");
  const tv = useTranslations("landing_v2.scene.venues");

  return (
    <StoryRow
      flip
      title={t("title")}
      body={t("body")}
      points={[t("point_1"), t("point_2"), t("point_3")]}
      visual={
        <VisualFrame caption={t("caption")}>
          <p className="mb-3 text-start text-sm font-semibold text-zinc-200">{t("section_label")}</p>
          <div className="space-y-3">
            {POSTS.map((post) => (
              <article key={post.venue} className="flex items-center gap-3 rounded-2xl bg-[#18191b] p-3 text-start">
                <div
                  className={`flex size-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${post.thumb} to-zinc-900`}
                  aria-hidden="true"
                >
                  <Sparkles className="size-5 text-white/80" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-zinc-500">
                    {t(`kind_${post.kind}`)} · {tv(`${post.venue}.name`)}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-sm font-medium text-zinc-100">{tv(`${post.venue}.post_title`)}</p>
                  <p className="mt-0.5 text-xs text-zinc-400">{tv(`${post.venue}.post_schedule`)}</p>
                </div>
                <span className="shrink-0 rounded-full bg-[#8ab4f8] px-3 py-1 text-xs font-medium text-zinc-950">
                  {tv(`${post.venue}.post_button`)}
                </span>
              </article>
            ))}
          </div>
        </VisualFrame>
      }
    />
  );
}
