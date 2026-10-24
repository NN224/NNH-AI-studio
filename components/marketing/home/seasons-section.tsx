"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";

const SEASONS = ["ramadan", "eid", "national_day"] as const;

/** Special hours for the UAE calendar, given a full-width moment of its own. */
export function SeasonsSection(): React.JSX.Element {
  const t = useTranslations("home_story.seasons");

  return (
    <section className="relative z-10 border-y border-ui-12/5 bg-ui-1 py-14 md:py-20">
      <div className="mx-auto max-w-7xl px-6 text-center">
        <h2 className="mx-auto max-w-3xl text-3xl font-semibold leading-tight text-ui-12 text-balance md:text-4xl">
          {t("title")}
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-ui-7 md:text-lg">
          {t("body")}
        </p>

        <ul className="mt-12 grid gap-4 text-start sm:grid-cols-3">
          {SEASONS.map((season) => (
            <Card key={season} size="compact" className="p-5">
              <p className="text-lg font-semibold text-ui-12">
                {t(`items.${season}.name`)}
              </p>
              <p className="mt-1 text-sm text-ui-7">
                {t(`items.${season}.when`)}
              </p>
              <p className="mt-4 text-sm tabular-nums text-ui-9">
                {t(`items.${season}.hours`)}
              </p>
              <p className="mt-4 flex items-center gap-1.5 border-t border-ui-12/5 pt-3 text-xs text-success">
                <Check className="size-3.5" aria-hidden="true" />
                {t("saved")}
              </p>
            </Card>
          ))}
        </ul>
      </div>
    </section>
  );
}
