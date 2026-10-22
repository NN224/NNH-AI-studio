"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";

const SEASONS = ["ramadan", "eid", "national_day"] as const;

/** Special hours for the UAE calendar, given a full-width moment of its own. */
export function SeasonsSection(): React.JSX.Element {
  const t = useTranslations("home_story.seasons");

  return (
    <section className="relative z-10 border-y border-white/5 bg-[#0A0A0C] py-16 md:py-24">
      <div className="mx-auto max-w-5xl px-6 text-center">
        <h2 className="mx-auto max-w-3xl text-3xl font-semibold leading-tight text-white text-balance md:text-4xl">
          {t("title")}
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-zinc-400 md:text-lg">{t("body")}</p>

        <ul className="mt-12 grid gap-4 text-start sm:grid-cols-3">
          {SEASONS.map((season) => (
            <li key={season} className="rounded-2xl border border-white/[0.06] bg-[#18191b] p-5">
              <p className="text-lg font-semibold text-white">{t(`items.${season}.name`)}</p>
              <p className="mt-1 text-sm text-zinc-400">{t(`items.${season}.when`)}</p>
              <p className="mt-4 text-sm tabular-nums text-zinc-200">{t(`items.${season}.hours`)}</p>
              <p className="mt-4 flex items-center gap-1.5 border-t border-white/5 pt-3 text-xs text-emerald-400">
                <Check className="size-3.5" aria-hidden="true" />
                {t("saved")}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
