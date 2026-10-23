"use client";

import type React from "react";
import { cn } from "@/lib/utils";
import { isGooglePeriodOvernight } from "@/lib/profile/opening-hours";
import { useTranslations } from "next-intl";
import type { RegularHours } from "../../hooks/use-profile-data";
import { DAYS } from "./hours-constants";
import { formatTime, isToday } from "./hours-helpers";

interface WeeklyHoursGridProps {
  regularPeriods: NonNullable<RegularHours["periods"]>;
  getDayShortName: (dayValue: string) => string;
}

export function WeeklyHoursGrid({
  regularPeriods,
  getDayShortName,
}: WeeklyHoursGridProps): React.JSX.Element {
  const t = useTranslations("profile");

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-7 gap-2">
      {DAYS.map((day) => {
        const dayPeriods = regularPeriods.filter(
          (period) => period.openDay === day.value,
        );
        const isClosed = dayPeriods.length === 0;
        const is24Hours = dayPeriods.some((period) => {
          const openHours = period.openTime?.hours ?? null;
          const closeHours = period.closeTime?.hours ?? null;
          return openHours === 0 && closeHours === 24;
        });
        const today = isToday(day.value);

        return (
          <div
            key={day.value}
            className={cn(
              "text-center p-2 rounded-lg",
              today ? "bg-primary/10 border border-primary/20" : "bg-muted/50",
            )}
          >
            <p
              className={cn(
                "text-2xs font-medium mb-1",
                today ? "text-primary" : "text-muted-foreground",
              )}
            >
              {getDayShortName(day.value)}
            </p>
            {isClosed ? (
              <p className="text-2xs text-ui-6">{t("closed")}</p>
            ) : is24Hours ? (
              <p className="text-2xs text-emerald-400">{t("open_24_hours")}</p>
            ) : (
              <div className="space-y-0.5">
                {dayPeriods.map((period, i) => (
                  <p key={i} className="text-2xs text-foreground">
                    {formatTime(period.openTime)}
                    <br />
                    {formatTime(period.closeTime)}
                    {isGooglePeriodOvernight(period) && (
                      <span className="block text-3xs text-amber-400 font-medium">
                        {t("next_day")}
                      </span>
                    )}
                  </p>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
