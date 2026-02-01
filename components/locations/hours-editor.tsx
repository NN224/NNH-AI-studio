"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Clock, Plus, Trash2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Days of the week
const DAYS = [
  { value: "MONDAY", label: "Monday", labelAr: "الإثنين" },
  { value: "TUESDAY", label: "Tuesday", labelAr: "الثلاثاء" },
  { value: "WEDNESDAY", label: "Wednesday", labelAr: "الأربعاء" },
  { value: "THURSDAY", label: "Thursday", labelAr: "الخميس" },
  { value: "FRIDAY", label: "Friday", labelAr: "الجمعة" },
  { value: "SATURDAY", label: "Saturday", labelAr: "السبت" },
  { value: "SUNDAY", label: "Sunday", labelAr: "الأحد" },
];

// Generate time options (00:00 to 23:30 in 30-min intervals)
const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const hours = Math.floor(i / 2);
  const minutes = i % 2 === 0 ? 0 : 30;
  return {
    value: { hours, minutes },
    label: `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`,
  };
});

// Add 24:00 for closing time
const CLOSE_TIME_OPTIONS = [
  ...TIME_OPTIONS,
  { value: { hours: 24, minutes: 0 }, label: "24:00" },
];

interface DayTime {
  hours?: number;
  minutes?: number;
}

interface TimePeriod {
  openDay?: string | null;
  openTime?: DayTime | null;
  closeDay?: string | null;
  closeTime?: DayTime | null;
}

interface RegularHours {
  periods?: TimePeriod[] | null;
}

interface DaySchedule {
  isOpen: boolean;
  periods: Array<{
    openTime: { hours: number; minutes: number };
    closeTime: { hours: number; minutes: number };
  }>;
}

interface HoursEditorProps {
  value: RegularHours | null;
  onChange: (value: RegularHours | null) => void;
  disabled?: boolean;
}

// Convert periods array to day-based schedule
function periodsToSchedule(
  periods?: TimePeriod[] | null,
): Record<string, DaySchedule> {
  const schedule: Record<string, DaySchedule> = {};

  // Initialize all days as closed
  DAYS.forEach((day) => {
    schedule[day.value] = { isOpen: false, periods: [] };
  });

  if (!periods || !Array.isArray(periods)) return schedule;

  // Group periods by day
  periods.forEach((period) => {
    if (!period) return;

    const day = period.openDay;
    if (day && schedule[day]) {
      schedule[day].isOpen = true;

      // Handle Google's 24-hour format: openTime: {} means 00:00, closeTime: {hours: 24} means 24:00
      const openHours = period.openTime?.hours ?? 0; // Empty object = 0 (midnight)
      const openMinutes = period.openTime?.minutes ?? 0;
      const closeHours = period.closeTime?.hours ?? 24; // Default to 24 if missing
      const closeMinutes = period.closeTime?.minutes ?? 0;

      schedule[day].periods.push({
        openTime: { hours: openHours, minutes: openMinutes },
        closeTime: { hours: closeHours, minutes: closeMinutes },
      });
    }
  });

  return schedule;
}

// Convert day-based schedule back to periods array
function scheduleToPeriods(
  schedule: Record<string, DaySchedule>,
): TimePeriod[] {
  const periods: TimePeriod[] = [];

  DAYS.forEach((day) => {
    const daySchedule = schedule[day.value];
    if (daySchedule.isOpen && daySchedule.periods.length > 0) {
      daySchedule.periods.forEach((period) => {
        periods.push({
          openDay: day.value,
          openTime: period.openTime,
          closeDay: day.value, // Same day closing
          closeTime: period.closeTime,
        });
      });
    }
  });

  return periods;
}

// Format time for display
function formatTime(
  time: { hours: number; minutes: number } | undefined | null,
): string {
  if (
    !time ||
    typeof time.hours !== "number" ||
    typeof time.minutes !== "number"
  ) {
    return "09:00"; // Default fallback
  }
  return `${time.hours.toString().padStart(2, "0")}:${time.minutes.toString().padStart(2, "0")}`;
}

// Time selector component
function TimeSelect({
  value,
  onChange,
  options,
  disabled,
}: {
  value: DayTime | undefined | null;
  onChange: (value: { hours: number; minutes: number }) => void;
  options: typeof TIME_OPTIONS;
  disabled?: boolean;
}) {
  const isCompleteTime = (
    candidate: DayTime | undefined | null,
  ): candidate is { hours: number; minutes: number } =>
    typeof candidate?.hours === "number" &&
    typeof candidate.minutes === "number";

  const safeValue = isCompleteTime(value) ? value : { hours: 9, minutes: 0 };

  return (
    <Select
      value={formatTime(safeValue)}
      onValueChange={(val) => {
        const [h, m] = val.split(":").map(Number);
        onChange({ hours: h, minutes: m });
      }}
      disabled={disabled}
    >
      <SelectTrigger className="w-[100px] bg-zinc-900/50 border-white/10">
        <SelectValue />
      </SelectTrigger>
      <CustomSelectContent className="max-h-[200px]">
        {options.map((opt) => (
          <SelectItem key={opt.label} value={opt.label}>
            {opt.label}
          </SelectItem>
        ))}
      </CustomSelectContent>
    </Select>
  );
}

/**
 * HoursEditor Component
 *
 * Manages and edits business hours for a location.
 *
 * @param {RegularHours | null} value - The initial hours data containing periods
 * @param {(value: RegularHours | null) => void} onChange - Callback fired when hours change
 * @param {boolean} [disabled=false] - Whether the editor is disabled
 *
 * @description
 * Initializes schedule state via `periodsToSchedule` which converts the incoming
 * `value.periods` array into a day-based schedule. Updates are propagated via the
 * `onChange` callback after converting the schedule back to periods format.
 */
export function HoursEditor({ value, onChange, disabled }: HoursEditorProps) {
  const t = useTranslations("hoursEditor");
  const [schedule, setSchedule] = useState<Record<string, DaySchedule>>(() =>
    periodsToSchedule(value?.periods),
  );

  // Sync external value changes
  useEffect(() => {
    setSchedule(periodsToSchedule(value?.periods));
  }, [value]);

  // Update parent when schedule changes
  const updateSchedule = (newSchedule: Record<string, DaySchedule>) => {
    setSchedule(newSchedule);
    const periods = scheduleToPeriods(newSchedule);
    onChange(periods.length > 0 ? { periods } : null);
  };

  // Toggle day open/closed
  const toggleDay = (dayValue: string) => {
    const newSchedule = { ...schedule };
    newSchedule[dayValue] = {
      isOpen: !newSchedule[dayValue].isOpen,
      periods: newSchedule[dayValue].isOpen
        ? []
        : [
            {
              openTime: { hours: 9, minutes: 0 },
              closeTime: { hours: 17, minutes: 0 },
            },
          ],
    };
    updateSchedule(newSchedule);
  };

  // Add period to a day
  const addPeriod = (dayValue: string) => {
    const newSchedule = { ...schedule };
    newSchedule[dayValue].periods.push({
      openTime: { hours: 12, minutes: 0 },
      closeTime: { hours: 18, minutes: 0 },
    });
    updateSchedule(newSchedule);
  };

  // Remove period from a day
  const removePeriod = (dayValue: string, periodIndex: number) => {
    const newSchedule = { ...schedule };
    newSchedule[dayValue].periods.splice(periodIndex, 1);
    if (newSchedule[dayValue].periods.length === 0) {
      newSchedule[dayValue].isOpen = false;
    }
    updateSchedule(newSchedule);
  };

  // Update period time
  const updatePeriodTime = (
    dayValue: string,
    periodIndex: number,
    field: "openTime" | "closeTime",
    time: { hours: number; minutes: number },
  ) => {
    const newSchedule = { ...schedule };
    newSchedule[dayValue].periods[periodIndex][field] = time;
    updateSchedule(newSchedule);
  };

  // Copy hours to all days
  const copyToAllDays = (sourceDayValue: string) => {
    const sourceSchedule = schedule[sourceDayValue];
    if (!sourceSchedule.isOpen) return;

    const newSchedule = { ...schedule };
    DAYS.forEach((day) => {
      if (day.value !== sourceDayValue) {
        newSchedule[day.value] = {
          isOpen: true,
          periods: sourceSchedule.periods.map((p) => ({ ...p })),
        };
      }
    });
    updateSchedule(newSchedule);
  };

  return (
    <div className="space-y-3">
      {DAYS.map((day) => {
        const daySchedule = schedule[day.value];

        return (
          <div
            key={day.value}
            className={cn(
              "flex flex-col gap-2 p-3 rounded-lg transition-colors",
              daySchedule.isOpen
                ? "bg-zinc-800/50 border border-white/10"
                : "bg-zinc-900/30",
            )}
          >
            {/* Day header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Switch
                  checked={daySchedule.isOpen}
                  onCheckedChange={() => toggleDay(day.value)}
                  disabled={disabled}
                />
                <span
                  className={cn(
                    "font-medium min-w-[100px]",
                    daySchedule.isOpen ? "text-white" : "text-zinc-500",
                  )}
                >
                  {day.label}
                </span>
              </div>

              {daySchedule.isOpen && (
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToAllDays(day.value)}
                    disabled={disabled}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    <Copy className="w-3 h-3 mr-1" />
                    {t("copy_to_all")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => addPeriod(day.value)}
                    disabled={disabled}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    {t("add")}
                  </Button>
                </div>
              )}
            </div>

            {/* Time periods */}
            {daySchedule.isOpen && daySchedule.periods.length > 0 && (
              <div className="flex flex-col gap-2 ml-12">
                {daySchedule.periods.map((period, periodIndex) => (
                  <div key={periodIndex} className="flex items-center gap-2">
                    <TimeSelect
                      value={period.openTime}
                      onChange={(time) =>
                        updatePeriodTime(
                          day.value,
                          periodIndex,
                          "openTime",
                          time,
                        )
                      }
                      options={TIME_OPTIONS}
                      disabled={disabled}
                    />
                    <span className="text-zinc-500">–</span>
                    <TimeSelect
                      value={period.closeTime}
                      onChange={(time) =>
                        updatePeriodTime(
                          day.value,
                          periodIndex,
                          "closeTime",
                          time,
                        )
                      }
                      options={CLOSE_TIME_OPTIONS}
                      disabled={disabled}
                    />
                    {daySchedule.periods.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removePeriod(day.value, periodIndex)}
                        disabled={disabled}
                        className="h-8 w-8 text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Closed indicator */}
            {!daySchedule.isOpen && (
              <span className="ml-12 text-sm text-zinc-500">{t("closed")}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Display-only hours component
 *
 * @description Shows business hours in a read-only format with current open/closed status
 * @param {Object} props - Component props
 * @param {RegularHours | null} props.hours - The business hours to display
 * @returns {JSX.Element} A formatted display of business hours
 */
export function HoursDisplay({ hours }: { hours: RegularHours | null }) {
  const t = useTranslations("hoursEditor");
  if (!hours?.periods || hours.periods.length === 0) {
    return (
      <div className="flex items-center gap-2 text-zinc-500">
        <Clock className="w-4 h-4" />
        <span>{t("no_hours_set")}</span>
      </div>
    );
  }

  const schedule = periodsToSchedule(hours.periods);

  return (
    <div className="space-y-1">
      {DAYS.map((day) => {
        const daySchedule = schedule[day.value];

        return (
          <div key={day.value} className="flex items-center gap-4 text-sm">
            <span
              className={cn(
                "w-24",
                daySchedule.isOpen ? "text-zinc-300" : "text-zinc-500",
              )}
            >
              {day.label}
            </span>
            {daySchedule.isOpen ? (
              <span className="text-white">
                {daySchedule.periods
                  .map(
                    (p) =>
                      `${formatTime(p.openTime)} - ${formatTime(p.closeTime)}`,
                  )
                  .join(", ")}
              </span>
            ) : (
              <span className="text-zinc-500">{t("closed")}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
