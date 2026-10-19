export const DAYS_OF_WEEK = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export interface EditorPeriod {
  open: string;
  close: string;
}

export interface DaySchedule {
  isOpen: boolean;
  periods: EditorPeriod[];
}

export type EditorSchedule = Record<string, DaySchedule>;

export interface TimePeriod {
  hours?: number;
  minutes?: number;
}

export interface HoursPeriod {
  openDay?: string | null;
  closeDay?: string | null;
  openTime?: TimePeriod | null;
  closeTime?: TimePeriod | null;
}

export interface SpecialHour {
  startDate: { year: number; month: number; day: number };
  endDate?: { year: number; month: number; day: number };
  isClosed?: boolean;
  openTime?: TimePeriod;
  closeTime?: TimePeriod;
}

export interface RegularHours {
  periods?: HoursPeriod[] | null;
}

export interface CurrentHoursStatus {
  isOpen: boolean;
  statusKey: "closed_today" | "open_24_hours" | "closes_at" | "closed";
  closeTime?: TimePeriod;
}

/**
 * Returns the next day of the week, wrapping SATURDAY -> SUNDAY and SUNDAY -> MONDAY.
 */
export function getNextDay(day: string): string {
  const index = DAYS_OF_WEEK.indexOf(day as DayOfWeek);
  if (index === -1) return day;
  return DAYS_OF_WEEK[(index + 1) % DAYS_OF_WEEK.length];
}

/**
 * Returns the previous day of the week, wrapping MONDAY -> SUNDAY.
 */
export function getPreviousDay(day: string): string {
  const index = DAYS_OF_WEEK.indexOf(day as DayOfWeek);
  if (index === -1) return day;
  return DAYS_OF_WEEK[(index - 1 + DAYS_OF_WEEK.length) % DAYS_OF_WEEK.length];
}

/**
 * Determines whether a period ends after midnight (overnight).
 * A period ending at 24:00 is considered closing at midnight on the same day.
 */
export function isOvernightPeriod(open: string, close: string): boolean {
  if (close === "24:00") return false;
  const [openH = 0, openM = 0] = open.split(":").map(Number);
  const [closeH = 0, closeM = 0] = close.split(":").map(Number);
  if (closeH === 24) return false;
  return closeH * 60 + closeM <= openH * 60 + openM;
}

/**
 * Checks if a Google period is overnight.
 */
export function isGooglePeriodOvernight(period: HoursPeriod): boolean {
  if (!period || !period.openDay) return false;
  const nextDay = getNextDay(period.openDay);
  if (period.closeDay === nextDay) return true;
  const closeH = period.closeTime?.hours ?? 24;
  if (closeH === 24) return false;
  const openH = period.openTime?.hours ?? 0;
  const openM = period.openTime?.minutes ?? 0;
  const closeM = period.closeTime?.minutes ?? 0;
  return closeH * 60 + closeM <= openH * 60 + openM;
}

/**
 * Converts editor state into Google Business Profile API regularHours periods.
 * Overnight periods (where close <= open, except 24:00) get closeDay = next day.
 */
export function toGooglePeriods(
  editorDays:
    | EditorSchedule
    | Array<{
        day?: string;
        value?: string;
        isOpen: boolean;
        periods: EditorPeriod[];
      }>,
): HoursPeriod[] {
  const periods: HoursPeriod[] = [];
  const dayList: Array<{ day: string; schedule: DaySchedule }> = [];

  if (Array.isArray(editorDays)) {
    for (const item of editorDays) {
      const dayKey = item.day ?? item.value;
      if (dayKey) {
        dayList.push({ day: dayKey, schedule: item });
      }
    }
  } else if (editorDays && typeof editorDays === "object") {
    for (const day of DAYS_OF_WEEK) {
      if (day in editorDays) {
        dayList.push({ day, schedule: editorDays[day] });
      }
    }
    for (const [day, schedule] of Object.entries(editorDays)) {
      if (!DAYS_OF_WEEK.includes(day as DayOfWeek)) {
        dayList.push({ day, schedule });
      }
    }
  }

  for (const { day, schedule } of dayList) {
    if (!schedule.isOpen || !Array.isArray(schedule.periods)) {
      continue;
    }

    for (const period of schedule.periods) {
      if (!period.open || !period.close) continue;

      const [openH = 0, openM = 0] = period.open.split(":").map(Number);
      const [closeH = 0, closeM = 0] = period.close.split(":").map(Number);

      const openMinutes = openH * 60 + openM;
      const closeMinutes = closeH * 60 + closeM;

      let closeDay: string;
      let closeTime: TimePeriod;

      if (period.close === "24:00" || closeH === 24) {
        closeDay = day;
        closeTime = { hours: 24, minutes: closeM };
      } else if (closeMinutes <= openMinutes) {
        closeDay = getNextDay(day);
        closeTime = { hours: closeH, minutes: closeM };
      } else {
        closeDay = day;
        closeTime = { hours: closeH, minutes: closeM };
      }

      periods.push({
        openDay: day,
        openTime: { hours: openH, minutes: openM },
        closeDay,
        closeTime,
      });
    }
  }

  return periods;
}

/**
 * Converts Google Business Profile API periods into internal editor state.
 * A period whose closeDay is the next day becomes an overnight period on its open day.
 */
export function fromGooglePeriods(
  periods?: HoursPeriod[] | null,
): Record<string, DaySchedule> {
  const schedule: Record<string, DaySchedule> = {};
  for (const day of DAYS_OF_WEEK) {
    schedule[day] = { isOpen: false, periods: [] };
  }

  if (!periods || !Array.isArray(periods)) {
    return schedule;
  }

  for (const period of periods) {
    if (!period || !period.openDay) continue;

    const day = period.openDay;
    if (!schedule[day]) {
      schedule[day] = { isOpen: false, periods: [] };
    }

    schedule[day].isOpen = true;

    const openH = period.openTime?.hours ?? 0;
    const openM = period.openTime?.minutes ?? 0;

    let closeH = period.closeTime?.hours;
    const closeM = period.closeTime?.minutes ?? 0;

    if (closeH === undefined || closeH === null) {
      closeH = period.closeDay && period.closeDay !== day ? 0 : 24;
    }

    const openStr = `${openH.toString().padStart(2, "0")}:${openM.toString().padStart(2, "0")}`;
    const closeStr = `${closeH.toString().padStart(2, "0")}:${closeM.toString().padStart(2, "0")}`;

    schedule[day].periods.push({
      open: openStr,
      close: closeStr,
    });
  }

  return schedule;
}

function getZonedDayAndTime(
  date: Date,
  timeZone: string,
): { day: string; minutes: number } {
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "long",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23",
    });
    const parts = formatter.formatToParts(date);
    let weekdayStr = "";
    let hourStr = "0";
    let minuteStr = "0";
    for (const part of parts) {
      if (part.type === "weekday") weekdayStr = part.value;
      else if (part.type === "hour") hourStr = part.value;
      else if (part.type === "minute") minuteStr = part.value;
    }
    const hours = parseInt(hourStr, 10) % 24;
    const minutes = parseInt(minuteStr, 10);
    return {
      day: weekdayStr.trim().toUpperCase(),
      minutes: hours * 60 + minutes,
    };
  } catch {
    const days = [
      "SUNDAY",
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
    ];
    return {
      day: days[date.getDay()],
      minutes: date.getHours() * 60 + date.getMinutes(),
    };
  }
}

function getZonedDate(
  date: Date,
  timeZone: string,
): { year: number; month: number; day: number } {
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    const parts = formatter.formatToParts(date);
    let year = date.getFullYear();
    let month = date.getMonth() + 1;
    let day = date.getDate();
    for (const part of parts) {
      if (part.type === "year") year = parseInt(part.value, 10);
      else if (part.type === "month") month = parseInt(part.value, 10);
      else if (part.type === "day") day = parseInt(part.value, 10);
    }
    return { year, month, day };
  } catch {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
    };
  }
}

/**
 * Checks whether a given day corresponds to today in the specified timezone.
 */
export function isTodayInTimeZone(
  day: string,
  timeZone: string = "Asia/Dubai",
  now: Date = new Date(),
): boolean {
  const { day: currentDay } = getZonedDayAndTime(now, timeZone);
  return currentDay === day;
}

/**
 * Checks whether a venue is open at a given Date and timezone, handling overnight periods.
 */
export function isOpenAt(
  periods: HoursPeriod[] | null | undefined,
  date: Date = new Date(),
  timeZone: string = "Asia/Dubai",
): boolean {
  if (!periods || !Array.isArray(periods) || periods.length === 0) {
    return false;
  }

  const { day: currentDay, minutes: currentMinutes } = getZonedDayAndTime(
    date,
    timeZone,
  );

  for (const period of periods) {
    if (!period || !period.openDay) continue;

    const openDay = period.openDay;
    const openH = period.openTime?.hours ?? 0;
    const openM = period.openTime?.minutes ?? 0;
    const closeH = period.closeTime?.hours ?? 24;
    const closeM = period.closeTime?.minutes ?? 0;

    const openMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;

    const nextDayOfOpen = getNextDay(openDay);
    const isOvernight =
      period.closeDay === nextDayOfOpen ||
      (closeH !== 24 && closeMinutes <= openMinutes);

    if (isOvernight) {
      if (openDay === currentDay && currentMinutes >= openMinutes) {
        return true;
      }
      if (nextDayOfOpen === currentDay && currentMinutes < closeMinutes) {
        return true;
      }
    } else {
      if (openDay === currentDay) {
        if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Computes current hours status handling overnight periods and specified timezone (default Asia/Dubai).
 */
export function getCurrentHoursStatus(
  regularHours: RegularHours | null | undefined,
  specialHours: SpecialHour[] | null | undefined,
  now: Date = new Date(),
  timeZone: string = "Asia/Dubai",
): CurrentHoursStatus | null {
  if (specialHours && specialHours.length > 0) {
    const zonedDate = getZonedDate(now, timeZone);
    const currentDateKey =
      zonedDate.year * 10000 + zonedDate.month * 100 + zonedDate.day;

    const currentSpecialHours = specialHours.find((sh) => {
      const startKey =
        sh.startDate.year * 10000 + sh.startDate.month * 100 + sh.startDate.day;
      const endKey = sh.endDate
        ? sh.endDate.year * 10000 + sh.endDate.month * 100 + sh.endDate.day
        : startKey;
      return currentDateKey >= startKey && currentDateKey <= endKey;
    });

    if (currentSpecialHours !== undefined) {
      if (currentSpecialHours.isClosed === true) {
        return { isOpen: false, statusKey: "closed_today" };
      }

      const { minutes: nowMinutes } = getZonedDayAndTime(now, timeZone);
      const openH = currentSpecialHours.openTime?.hours ?? 0;
      const openM = currentSpecialHours.openTime?.minutes ?? 0;
      const closeH = currentSpecialHours.closeTime?.hours ?? 24;
      const closeM = currentSpecialHours.closeTime?.minutes ?? 0;
      const openTotal = openH * 60 + openM;
      const closeTotal = closeH * 60 + closeM;

      if (openH === 0 && openM === 0 && closeH === 24) {
        return { isOpen: true, statusKey: "open_24_hours" };
      }

      if (nowMinutes >= openTotal && nowMinutes < closeTotal) {
        return {
          isOpen: true,
          statusKey: "closes_at",
          closeTime: currentSpecialHours.closeTime,
        };
      }

      return { isOpen: false, statusKey: "closed" };
    }
  }

  const periods = regularHours?.periods ?? [];
  if (periods.length === 0) {
    return null;
  }

  const { day: currentDay, minutes: currentMinutes } = getZonedDayAndTime(
    now,
    timeZone,
  );

  for (const period of periods) {
    if (!period || !period.openDay) continue;

    const openDay = period.openDay;
    const openH = period.openTime?.hours ?? 0;
    const openM = period.openTime?.minutes ?? 0;
    const closeH = period.closeTime?.hours ?? 24;
    const closeM = period.closeTime?.minutes ?? 0;

    const openMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;

    const nextDayOfOpen = getNextDay(openDay);
    const isOvernight =
      period.closeDay === nextDayOfOpen ||
      (closeH !== 24 && closeMinutes <= openMinutes);

    if (isOvernight) {
      if (openDay === currentDay && currentMinutes >= openMinutes) {
        return {
          isOpen: true,
          statusKey: "closes_at",
          closeTime: period.closeTime ?? { hours: closeH, minutes: closeM },
        };
      }
      if (nextDayOfOpen === currentDay && currentMinutes < closeMinutes) {
        return {
          isOpen: true,
          statusKey: "closes_at",
          closeTime: period.closeTime ?? { hours: closeH, minutes: closeM },
        };
      }
    } else {
      if (openDay === currentDay) {
        if (openMinutes === 0 && closeH === 24) {
          return { isOpen: true, statusKey: "open_24_hours" };
        }
        if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
          return {
            isOpen: true,
            statusKey: "closes_at",
            closeTime: period.closeTime ?? { hours: closeH, minutes: closeM },
          };
        }
      }
    }
  }

  const hasScheduledHoursToday = periods.some((period) => {
    if (!period || !period.openDay) return false;
    if (period.openDay === currentDay) return true;
    const nextDayOfOpen = getNextDay(period.openDay);
    const closeH = period.closeTime?.hours ?? 24;
    const openMin =
      (period.openTime?.hours ?? 0) * 60 + (period.openTime?.minutes ?? 0);
    const closeMin = closeH * 60 + (period.closeTime?.minutes ?? 0);
    const isOvernight =
      period.closeDay === nextDayOfOpen ||
      (closeH !== 24 && closeMin <= openMin);
    return isOvernight && nextDayOfOpen === currentDay;
  });

  return {
    isOpen: false,
    statusKey: hasScheduledHoursToday ? "closed" : "closed_today",
  };
}
