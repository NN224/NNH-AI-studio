"use client";

import type React from "react";
import { Copy, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { isOvernightPeriod } from "@/lib/profile/opening-hours";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { CLOSE_TIME_OPTIONS, TIME_OPTIONS } from "./hours-constants";
import type { DaySchedule } from "./hours-helpers";
import { TimeSelect } from "./time-select";

interface DayRowProps {
  dayValue: string;
  dayName: string;
  daySchedule: DaySchedule;
  onToggle: (dayValue: string) => void;
  onUpdatePeriod: (
    dayValue: string,
    periodIndex: number,
    field: "open" | "close",
    value: string,
  ) => void;
  onAddPeriod: (dayValue: string) => void;
  onRemovePeriod: (dayValue: string, periodIndex: number) => void;
  onCopyToAll: (dayValue: string) => void;
}

export function DayRow({
  dayValue,
  dayName,
  daySchedule,
  onToggle,
  onUpdatePeriod,
  onAddPeriod,
  onRemovePeriod,
  onCopyToAll,
}: DayRowProps): React.JSX.Element {
  const t = useTranslations("profile");

  return (
    <div
      className={cn(
        "rounded-lg border p-2 transition-colors",
        daySchedule.isOpen
          ? "bg-ui-3/50 border-border"
          : "bg-ui-2/50 border-border",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Switch
            checked={daySchedule.isOpen}
            onCheckedChange={() => onToggle(dayValue)}
            className="data-[state=checked]:bg-primary scale-75"
          />
          <span
            className={cn(
              "text-xs font-medium min-w-8 shrink-0",
              daySchedule.isOpen ? "text-ui-12" : "text-ui-6",
            )}
          >
            {dayName}
          </span>
        </div>

        {daySchedule.isOpen ? (
          <div className="flex items-center gap-1 flex-wrap justify-end">
            {daySchedule.periods.map((period, idx) => (
              <div key={idx} className="flex items-center gap-0.5">
                <TimeSelect
                  value={period.open}
                  onChange={(v) => onUpdatePeriod(dayValue, idx, "open", v)}
                  options={TIME_OPTIONS}
                />
                <span className="text-muted-foreground text-2xs">-</span>
                <TimeSelect
                  value={period.close}
                  onChange={(v) => onUpdatePeriod(dayValue, idx, "close", v)}
                  options={CLOSE_TIME_OPTIONS}
                />
                {isOvernightPeriod(period.open, period.close) && (
                  <span className="text-2xs text-warning font-medium px-1 whitespace-nowrap">
                    {t("until_next_day", { time: period.close })}
                  </span>
                )}
                {daySchedule.periods.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onRemovePeriod(dayValue, idx)}
                  >
                    <X className="size-3" />
                  </Button>
                )}
              </div>
            ))}
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onAddPeriod(dayValue)}
              title={t("add_time_slot")}
            >
              <Plus className="size-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onCopyToAll(dayValue)}
              title={t("copy_to_all_days")}
            >
              <Copy className="size-3" />
            </Button>
          </div>
        ) : (
          <span className="text-2xs text-ui-6">{t("closed")}</span>
        )}
      </div>
    </div>
  );
}
