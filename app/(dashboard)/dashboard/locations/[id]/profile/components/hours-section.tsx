"use client";

import { useState, useEffect } from "react";
import {
  Clock,
  Sun,
  Moon,
  Calendar,
  AlertCircle,
  Plus,
  X,
  Copy,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { SectionWrapper } from "./section-wrapper";
import type {
  ProfileData,
  RegularHours,
  SpecialHour,
  TimePeriod,
} from "../hooks/use-profile-data";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

// ============================================================================
// Constants
// ============================================================================

const DAYS = [
  { value: "MONDAY", label: "Mon", fullLabel: "Monday" },
  { value: "TUESDAY", label: "Tue", fullLabel: "Tuesday" },
  { value: "WEDNESDAY", label: "Wed", fullLabel: "Wednesday" },
  { value: "THURSDAY", label: "Thu", fullLabel: "Thursday" },
  { value: "FRIDAY", label: "Fri", fullLabel: "Friday" },
  { value: "SATURDAY", label: "Sat", fullLabel: "Saturday" },
  { value: "SUNDAY", label: "Sun", fullLabel: "Sunday" },
];

const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const hours = Math.floor(i / 2);
  const minutes = i % 2 === 0 ? 0 : 30;
  return {
    value: `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`,
    label: `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`,
  };
});

const CLOSE_TIME_OPTIONS = [
  ...TIME_OPTIONS,
  { value: "24:00", label: "24:00" },
];

const TEMPLATES = [
  {
    name: "9-5",
    schedule: {
      MONDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      TUESDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      WEDNESDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      THURSDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      FRIDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      SATURDAY: { isOpen: false, periods: [] },
      SUNDAY: { isOpen: false, periods: [] },
    },
  },
  {
    name: "24/7",
    schedule: {
      MONDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      TUESDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      WEDNESDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      THURSDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      FRIDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      SATURDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      SUNDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
    },
  },
];

// ============================================================================
// Types
// ============================================================================

interface DaySchedule {
  isOpen: boolean;
  periods: Array<{ open: string; close: string }>;
}

interface SpecialDay {
  id: string;
  date: string;
  isClosed: boolean;
  openTime: string;
  closeTime: string;
}

// ============================================================================
// Helpers
// ============================================================================

function formatTime(time: TimePeriod | null | undefined): string {
  if (time === null || time === undefined || typeof time.hours !== "number") {
    return "";
  }
  const h = time.hours;
  const m = time.minutes ?? 0;
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function formatDate(date: {
  year: number;
  month: number;
  day: number;
}): string {
  return new Date(date.year, date.month - 1, date.day).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
    },
  );
}

function isToday(day: string): boolean {
  const days = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ];
  return days[new Date().getDay()] === day;
}

function getCurrentStatus(
  regularHours: RegularHours | null,
): { isOpen: boolean; text: string } | null {
  const periods = regularHours?.periods ?? [];
  if (periods.length === 0) return null;

  const now = new Date();
  const days = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ];
  const today = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayPeriods = periods.filter((p) => p.openDay === today);
  if (todayPeriods.length === 0) return { isOpen: false, text: "Closed today" };

  for (const period of todayPeriods) {
    const openHours = period.openTime?.hours ?? 0;
    const openMinutes = period.openTime?.minutes ?? 0;
    const closeHours = period.closeTime?.hours ?? 24;
    const closeMinutes = period.closeTime?.minutes ?? 0;

    const openTime = openHours * 60 + openMinutes;
    const closeTime = closeHours * 60 + closeMinutes;

    if (openHours === 0 && closeHours === 24) {
      return { isOpen: true, text: "Open 24 hours" };
    }

    if (currentMinutes >= openTime && currentMinutes < closeTime) {
      return { isOpen: true, text: `Closes ${formatTime(period.closeTime)}` };
    }
  }

  return { isOpen: false, text: "Closed" };
}

// Convert API format to internal schedule
function periodsToSchedule(
  periods?: RegularHours["periods"],
): Record<string, DaySchedule> {
  const schedule: Record<string, DaySchedule> = {};
  DAYS.forEach((day) => {
    schedule[day.value] = { isOpen: false, periods: [] };
  });

  if (periods === null || periods === undefined) return schedule;

  periods.forEach((period) => {
    if (
      period === null ||
      period === undefined ||
      period.openDay === null ||
      period.openDay === undefined
    ) {
      return;
    }
    const day = period.openDay;
    const daySchedule = schedule[day];
    if (daySchedule === undefined) return;

    daySchedule.isOpen = true;
    const openH = period.openTime?.hours ?? 0;
    const openM = period.openTime?.minutes ?? 0;
    const closeH = period.closeTime?.hours ?? 24;
    const closeM = period.closeTime?.minutes ?? 0;
    daySchedule.periods.push({
      open: `${openH.toString().padStart(2, "0")}:${openM.toString().padStart(2, "0")}`,
      close: `${closeH.toString().padStart(2, "0")}:${closeM.toString().padStart(2, "0")}`,
    });
  });

  return schedule;
}

// Convert internal schedule to API format
function scheduleToPeriods(
  schedule: Record<string, DaySchedule>,
): RegularHours["periods"] {
  const periods: NonNullable<RegularHours["periods"]> = [];

  DAYS.forEach((day) => {
    const daySchedule = schedule[day.value];
    if (daySchedule.isOpen && daySchedule.periods.length > 0) {
      daySchedule.periods.forEach((period) => {
        const [openH, openM] = period.open.split(":").map(Number);
        const [closeH, closeM] = period.close.split(":").map(Number);
        periods.push({
          openDay: day.value,
          openTime: { hours: openH, minutes: openM },
          closeDay: day.value,
          closeTime: { hours: closeH, minutes: closeM },
        });
      });
    }
  });

  return periods;
}

// Convert special hours to internal format
function specialHoursToInternal(
  specialHours?: SpecialHour[] | null,
): SpecialDay[] {
  if (specialHours === null || specialHours === undefined) return [];
  return specialHours.map((sh, index) => ({
    id: `special-${index}`,
    date: `${sh.startDate.year}-${sh.startDate.month.toString().padStart(2, "0")}-${sh.startDate.day.toString().padStart(2, "0")}`,
    isClosed: sh.isClosed ?? false,
    openTime: `${(sh.openTime?.hours ?? 9).toString().padStart(2, "0")}:${(sh.openTime?.minutes ?? 0).toString().padStart(2, "0")}`,
    closeTime: `${(sh.closeTime?.hours ?? 17).toString().padStart(2, "0")}:${(sh.closeTime?.minutes ?? 0).toString().padStart(2, "0")}`,
  }));
}

// Convert internal format to API format
function internalToSpecialHours(specialDays: SpecialDay[]): SpecialHour[] {
  return specialDays.map((sd) => {
    const [year, month, day] = sd.date.split("-").map(Number);
    const [openH, openM] = sd.openTime.split(":").map(Number);
    const [closeH, closeM] = sd.closeTime.split(":").map(Number);
    return {
      startDate: { year, month, day },
      endDate: { year, month, day },
      isClosed: sd.isClosed,
      openTime: sd.isClosed ? undefined : { hours: openH, minutes: openM },
      closeTime: sd.isClosed ? undefined : { hours: closeH, minutes: closeM },
    };
  });
}

// ============================================================================
// Time Select Component
// ============================================================================

function TimeSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: typeof TIME_OPTIONS;
}): React.JSX.Element {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[70px] h-7 bg-zinc-800/50 border-zinc-700 text-white text-[10px] px-2">
        <SelectValue />
      </SelectTrigger>
      <CustomSelectContent className="max-h-[200px] bg-zinc-900 border-zinc-700">
        {options.map((opt) => (
          <SelectItem
            key={opt.value}
            value={opt.value}
            className="text-zinc-300 text-xs"
          >
            {opt.label}
          </SelectItem>
        ))}
      </CustomSelectContent>
    </Select>
  );
}

// ============================================================================
// Component
// ============================================================================

interface HoursSectionProps {
  data: ProfileData;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
}

export function HoursSection({
  data,
  onUpdate,
  isUpdating,
}: HoursSectionProps): React.JSX.Element {
  const t = useTranslations("profile");
  const [isEditing, setIsEditing] = useState(false);
  const [schedule, setSchedule] = useState<Record<string, DaySchedule>>(() =>
    periodsToSchedule(data.regularHours?.periods),
  );
  const [specialDays, setSpecialDays] = useState<SpecialDay[]>(() =>
    specialHoursToInternal(data.specialHours),
  );
  const [specialHoursOpen, setSpecialHoursOpen] = useState(false);

  // Reset when data changes or editing starts
  useEffect((): void => {
    if (isEditing) {
      setSchedule(periodsToSchedule(data.regularHours?.periods));
      setSpecialDays(specialHoursToInternal(data.specialHours));
    }
  }, [isEditing, data.regularHours, data.specialHours]);

  const regularPeriods = data.regularHours?.periods ?? [];
  const specialHours = data.specialHours ?? [];
  const hasHours = regularPeriods.length > 0;
  const hasSpecialHours = specialHours.length > 0;
  const currentStatus = getCurrentStatus(data.regularHours);
  const statusText =
    currentStatus !== null
      ? currentStatus.isOpen
        ? t("open_now")
        : t("closed")
      : t("not_set");

  const isComplete = hasHours;
  const percentage = isComplete ? 100 : 0;

  // Schedule operations
  const toggleDay = (dayValue: string): void => {
    setSchedule((prev) => ({
      ...prev,
      [dayValue]: {
        isOpen: !prev[dayValue].isOpen,
        periods: prev[dayValue].isOpen
          ? []
          : [{ open: "09:00", close: "17:00" }],
      },
    }));
  };

  const updatePeriod = (
    dayValue: string,
    periodIndex: number,
    field: "open" | "close",
    value: string,
  ): void => {
    setSchedule((prev) => ({
      ...prev,
      [dayValue]: {
        ...prev[dayValue],
        periods: prev[dayValue].periods.map((p, i) =>
          i === periodIndex ? { ...p, [field]: value } : p,
        ),
      },
    }));
  };

  const addPeriod = (dayValue: string): void => {
    setSchedule((prev) => ({
      ...prev,
      [dayValue]: {
        ...prev[dayValue],
        periods: [...prev[dayValue].periods, { open: "12:00", close: "18:00" }],
      },
    }));
  };

  const removePeriod = (dayValue: string, periodIndex: number): void => {
    setSchedule((prev) => {
      const newPeriods = prev[dayValue].periods.filter(
        (_, i) => i !== periodIndex,
      );
      return {
        ...prev,
        [dayValue]: { isOpen: newPeriods.length > 0, periods: newPeriods },
      };
    });
  };

  const copyToAllDays = (sourceDayValue: string): void => {
    const source = schedule[sourceDayValue];
    if (!source.isOpen) return;
    setSchedule((prev) => {
      const newSchedule = { ...prev };
      DAYS.forEach((day) => {
        if (day.value !== sourceDayValue) {
          newSchedule[day.value] = {
            isOpen: true,
            periods: source.periods.map((p) => ({ ...p })),
          };
        }
      });
      return newSchedule;
    });
    toast.success(t("hours_copied_to_all"));
  };

  const applyTemplate = (template: (typeof TEMPLATES)[0]): void => {
    setSchedule(template.schedule);
    toast.success(t("template_applied", { name: template.name }));
  };

  // Special hours operations
  const addSpecialDay = (): void => {
    const today = new Date().toISOString().split("T")[0];
    setSpecialDays((prev) => [
      ...prev,
      {
        id: `special-${Date.now()}`,
        date: today,
        isClosed: false,
        openTime: "09:00",
        closeTime: "17:00",
      },
    ]);
  };

  const removeSpecialDay = (id: string): void => {
    setSpecialDays((prev) => prev.filter((d) => d.id !== id));
  };

  const updateSpecialDay = (id: string, updates: Partial<SpecialDay>): void => {
    setSpecialDays((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    );
  };

  // Save
  const handleSave = async (): Promise<void> => {
    const periods = scheduleToPeriods(schedule);
    const special = internalToSpecialHours(specialDays);
    const success = await onUpdate({
      regularHours:
        Array.isArray(periods) && periods.length > 0 ? { periods } : null,
      specialHours:
        Array.isArray(special) && special.length > 0 ? special : null,
    });
    if (success) {
      setIsEditing(false);
    }
  };

  // Cancel
  const handleCancel = (): void => {
    setSchedule(periodsToSchedule(data.regularHours?.periods));
    setSpecialDays(specialHoursToInternal(data.specialHours));
    setIsEditing(false);
  };

  return (
    <SectionWrapper
      title={t("business_hours")}
      subtitle={statusText}
      icon={Clock}
      isComplete={isComplete}
      percentage={percentage}
      isEditing={isEditing}
      onEdit={() => setIsEditing(true)}
      onCancel={handleCancel}
      onSave={handleSave}
      isSaving={isUpdating}
      preview={
        currentStatus !== null ? (
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "w-2 h-2 rounded-full",
                currentStatus.isOpen
                  ? "bg-emerald-500 animate-pulse"
                  : "bg-zinc-500",
              )}
            />
            <span
              className={cn(
                "text-xs",
                currentStatus.isOpen ? "text-emerald-400" : "text-zinc-400",
              )}
            >
              {currentStatus.isOpen ? t("open") : t("closed")}
            </span>
          </div>
        ) : null
      }
      editContent={
        <div className="space-y-4">
          {/* Templates */}
          <div className="flex gap-2">
            {TEMPLATES.map((template) => (
              <button
                key={template.name}
                onClick={() => applyTemplate(template)}
                className="px-2.5 py-1 text-[10px] bg-zinc-800 border border-zinc-700 rounded hover:border-primary/50 transition-colors text-white"
              >
                {template.name}
              </button>
            ))}
          </div>

          {/* Weekly Schedule */}
          <div className="space-y-1">
            {DAYS.map((day) => {
              const daySchedule = schedule[day.value];
              return (
                <div
                  key={day.value}
                  className={cn(
                    "rounded-lg border p-2 transition-colors",
                    daySchedule.isOpen
                      ? "bg-zinc-800/50 border-zinc-700/50"
                      : "bg-zinc-900/50 border-zinc-800/50",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={daySchedule.isOpen}
                        onCheckedChange={() => toggleDay(day.value)}
                        className="data-[state=checked]:bg-primary scale-75"
                      />
                      <span
                        className={cn(
                          "text-xs font-medium w-8",
                          daySchedule.isOpen ? "text-white" : "text-zinc-500",
                        )}
                      >
                        {day.label}
                      </span>
                    </div>

                    {daySchedule.isOpen ? (
                      <div className="flex items-center gap-1 flex-wrap justify-end">
                        {daySchedule.periods.map((period, idx) => (
                          <div key={idx} className="flex items-center gap-0.5">
                            <TimeSelect
                              value={period.open}
                              onChange={(v) =>
                                updatePeriod(day.value, idx, "open", v)
                              }
                              options={TIME_OPTIONS}
                            />
                            <span className="text-zinc-600 text-[10px]">-</span>
                            <TimeSelect
                              value={period.close}
                              onChange={(v) =>
                                updatePeriod(day.value, idx, "close", v)
                              }
                              options={CLOSE_TIME_OPTIONS}
                            />
                            {daySchedule.periods.length > 1 && (
                              <button
                                onClick={() => removePeriod(day.value, idx)}
                                className="p-0.5 text-zinc-500 hover:text-red-400"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          onClick={() => addPeriod(day.value)}
                          className="p-1 text-zinc-500 hover:text-white hover:bg-zinc-700/50 rounded"
                          title={t("add_time_slot")}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => copyToAllDays(day.value)}
                          className="p-1 text-zinc-500 hover:text-white hover:bg-zinc-700/50 rounded"
                          title={t("copy_to_all_days")}
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] text-zinc-500">
                        {t("closed")}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Special Hours */}
          <Collapsible
            open={specialHoursOpen}
            onOpenChange={setSpecialHoursOpen}
          >
            <CollapsibleTrigger asChild>
              <button className="w-full flex items-center justify-between p-2 bg-orange-950/30 border border-orange-500/20 rounded-lg hover:border-orange-500/40 transition-colors">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-orange-400" />
                  <span className="text-xs font-medium text-orange-200">
                    {t("special_hours")}
                  </span>
                  {specialDays.length > 0 && (
                    <span className="text-[10px] bg-orange-500/20 text-orange-300 px-1.5 py-0.5 rounded">
                      {specialDays.length}
                    </span>
                  )}
                </div>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-orange-400 transition-transform",
                    specialHoursOpen && "rotate-180",
                  )}
                />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2 space-y-2">
              {specialDays.map((sd) => (
                <div
                  key={sd.id}
                  className="p-2 bg-zinc-800/30 border border-zinc-700/50 rounded-lg space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <Input
                      type="date"
                      value={sd.date}
                      onChange={(e) =>
                        updateSpecialDay(sd.id, { date: e.target.value })
                      }
                      className="w-[130px] h-7 bg-zinc-800/50 border-zinc-700 text-white text-xs"
                    />
                    <button
                      onClick={() => removeSpecialDay(sd.id)}
                      className="p-1 text-zinc-500 hover:text-red-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={!sd.isClosed}
                      onCheckedChange={(checked) =>
                        updateSpecialDay(sd.id, { isClosed: !checked })
                      }
                      className="data-[state=checked]:bg-orange-500 scale-75"
                    />
                    <span className="text-[10px] text-zinc-400">
                      {sd.isClosed ? t("closed") : t("open")}
                    </span>
                    {!sd.isClosed && (
                      <div className="flex items-center gap-0.5 ml-auto">
                        <TimeSelect
                          value={sd.openTime}
                          onChange={(v) =>
                            updateSpecialDay(sd.id, { openTime: v })
                          }
                          options={TIME_OPTIONS}
                        />
                        <span className="text-zinc-600 text-[10px]">-</span>
                        <TimeSelect
                          value={sd.closeTime}
                          onChange={(v) =>
                            updateSpecialDay(sd.id, { closeTime: v })
                          }
                          options={CLOSE_TIME_OPTIONS}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={addSpecialDay}
                className="w-full border-dashed border-zinc-700 text-zinc-400 hover:text-white text-xs h-8"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                {t("add_special_date")}
              </Button>
            </CollapsibleContent>
          </Collapsible>
        </div>
      }
    >
      {/* View Mode Content */}
      {hasHours ? (
        <div className="space-y-4">
          {/* Current Status Card */}
          {currentStatus !== null && (
            <div
              className={cn(
                "flex items-center gap-3 p-3 rounded-lg",
                currentStatus.isOpen
                  ? "bg-emerald-500/10 border border-emerald-500/20"
                  : "bg-muted",
              )}
            >
              {currentStatus.isOpen ? (
                <Sun className="h-5 w-5 text-emerald-400" />
              ) : (
                <Moon className="h-5 w-5 text-zinc-400" />
              )}
              <div>
                <p
                  className={cn(
                    "text-sm font-medium",
                    currentStatus.isOpen ? "text-emerald-400" : "text-zinc-400",
                  )}
                >
                  {currentStatus.isOpen ? t("open_now") : t("currently_closed")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {currentStatus.text}
                </p>
              </div>
            </div>
          )}

          {/* Weekly Schedule */}
          <div className="grid grid-cols-7 gap-1">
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
                    today
                      ? "bg-primary/10 border border-primary/20"
                      : "bg-muted/50",
                  )}
                >
                  <p
                    className={cn(
                      "text-[10px] font-medium mb-1",
                      today ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {day.label}
                  </p>
                  {isClosed ? (
                    <p className="text-[10px] text-zinc-500">{t("closed")}</p>
                  ) : is24Hours ? (
                    <p className="text-[10px] text-emerald-400">
                      {t("open_24_hours")}
                    </p>
                  ) : (
                    <div className="space-y-0.5">
                      {dayPeriods.slice(0, 1).map((period, i) => (
                        <p key={i} className="text-[10px] text-foreground">
                          {formatTime(period.openTime)}
                          <br />
                          {formatTime(period.closeTime)}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Special Hours */}
          {hasSpecialHours && (
            <div className="mt-3 pt-3 border-t border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {t("special_hours")}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {specialHours.slice(0, 3).map((special, i) => {
                  const isClosed = special.isClosed === true;

                  return (
                    <div
                      key={i}
                      className={cn(
                        "px-2 py-1 rounded text-[10px]",
                        isClosed
                          ? "bg-red-500/10 text-red-400"
                          : "bg-muted text-foreground",
                      )}
                    >
                      {formatDate(special.startDate)}
                      {isClosed
                        ? " - Closed"
                        : ` - ${formatTime(special.openTime)}-${formatTime(special.closeTime)}`}
                    </div>
                  );
                })}
                {specialHours.length > 3 && (
                  <span className="text-[10px] text-muted-foreground">
                    +{specialHours.length - 3} more
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-4 py-4">
          <AlertCircle className="h-5 w-5 text-warning shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-foreground font-medium">
              {t("no_hours_set")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("no_hours_set_hint")}
            </p>
          </div>
        </div>
      )}
    </SectionWrapper>
  );
}
