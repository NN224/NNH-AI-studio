"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Check, Clock } from "lucide-react";
import { StoryRow, VisualFrame } from "./story-row";

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export function HoursStory(): React.JSX.Element {
  const t = useTranslations("home_story.hours");

  return (
    <StoryRow
      title={t("title")}
      body={t("body")}
      points={[t("point_1"), t("point_2"), t("point_3")]}
      visual={
        <VisualFrame caption={t("caption")}>
          <div className="rounded-2xl bg-[#18191b] p-4 text-start">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="size-4 text-zinc-400" aria-hidden="true" />
              <span className="font-medium text-[#81c995]">{t("open")}</span>
              <span className="text-zinc-500">·</span>
              <span className="text-zinc-300">{t("closes")}</span>
            </div>

            <div className="mt-4 rounded-xl border border-primary/30 bg-primary/[0.06] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-zinc-100">{t("special_name")}</p>
                <span className="flex items-center gap-1 text-[11px] text-emerald-400">
                  <Check className="size-3" aria-hidden="true" />
                  {t("saved")}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">{t("special_hours")}</p>
            </div>

            <dl className="mt-4 divide-y divide-white/5 text-sm">
              {DAYS.map((day) => (
                <div key={day} className="flex items-center justify-between py-2">
                  <dt className="text-zinc-400">{t(`days.${day}`)}</dt>
                  <dd className="tabular-nums text-zinc-200">
                    {day === "fri" || day === "sat" ? t("weekend_hours") : t("week_hours")}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </VisualFrame>
      }
    />
  );
}
