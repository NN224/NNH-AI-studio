import {
  fromGooglePeriods,
  isTodayInTimeZone,
  toGooglePeriods,
} from "@/lib/profile/opening-hours";
import type {
  RegularHours,
  SpecialHour,
  TimePeriod,
} from "../../hooks/use-profile-data";

export interface DaySchedule {
  isOpen: boolean;
  periods: Array<{ open: string; close: string }>;
}

export interface SpecialDay {
  id: string;
  date: string;
  isClosed: boolean;
  openTime: string;
  closeTime: string;
}

export function formatTime(time: TimePeriod | null | undefined): string {
  if (time === null || time === undefined || typeof time.hours !== "number") {
    return "";
  }
  const h = time.hours;
  const m = time.minutes ?? 0;
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

export function formatDate(date: {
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

export function isToday(day: string): boolean {
  return isTodayInTimeZone(day, "Asia/Dubai");
}

// Convert API format to internal schedule
export function periodsToSchedule(
  periods?: RegularHours["periods"],
): Record<string, DaySchedule> {
  return fromGooglePeriods(periods);
}

// Convert internal schedule to API format
export function scheduleToPeriods(
  schedule: Record<string, DaySchedule>,
): RegularHours["periods"] {
  return toGooglePeriods(schedule);
}

// Convert special hours to internal format
export function specialHoursToInternal(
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
export function internalToSpecialHours(specialDays: SpecialDay[]): SpecialHour[] {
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
