export interface HoursStatusTimePeriod {
  hours?: number;
  minutes?: number;
}

export interface HoursStatusHoursPeriod {
  openDay?: string | null;
  closeDay?: string | null;
  openTime?: HoursStatusTimePeriod | null;
  closeTime?: HoursStatusTimePeriod | null;
}

export interface HoursStatusRegularHours {
  periods?: HoursStatusHoursPeriod[] | null;
}

export interface HoursStatusSpecialHour {
  startDate: { year: number; month: number; day: number };
  endDate?: { year: number; month: number; day: number };
  isClosed?: boolean;
  openTime?: HoursStatusTimePeriod;
  closeTime?: HoursStatusTimePeriod;
}

export interface CurrentHoursStatus {
  isOpen: boolean;
  statusKey: "closed_today" | "open_24_hours" | "closes_at" | "closed";
  closeTime?: HoursStatusTimePeriod;
}

const DAYS = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
] as const;

function toDateKey(date: { year: number; month: number; day: number }): number {
  return date.year * 10000 + date.month * 100 + date.day;
}

function getCurrentDateKey(now: Date): number {
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
}

function isDateWithinRange(
  now: Date,
  startDate: { year: number; month: number; day: number },
  endDate?: { year: number; month: number; day: number },
): boolean {
  const currentKey = getCurrentDateKey(now);
  const startKey = toDateKey(startDate);
  const endKey = toDateKey(endDate ?? startDate);

  return currentKey >= startKey && currentKey <= endKey;
}

function getStatusForWindow(
  openTime: HoursStatusTimePeriod | null | undefined,
  closeTime: HoursStatusTimePeriod | null | undefined,
  nowMinutes: number,
): CurrentHoursStatus {
  const openHours = openTime?.hours ?? 0;
  const openMinutes = openTime?.minutes ?? 0;
  const closeHours = closeTime?.hours ?? 24;
  const closeMinutes = closeTime?.minutes ?? 0;
  const openTotal = openHours * 60 + openMinutes;
  const closeTotal = closeHours * 60 + closeMinutes;

  if (openHours === 0 && openMinutes === 0 && closeHours === 24) {
    return { isOpen: true, statusKey: "open_24_hours" };
  }

  if (nowMinutes >= openTotal && nowMinutes < closeTotal) {
    return {
      isOpen: true,
      statusKey: "closes_at",
      closeTime: closeTime ?? undefined,
    };
  }

  return { isOpen: false, statusKey: "closed" };
}

export function getCurrentHoursStatus(
  regularHours: HoursStatusRegularHours | null | undefined,
  specialHours: HoursStatusSpecialHour[] | null | undefined,
  now: Date = new Date(),
): CurrentHoursStatus | null {
  const currentSpecialHours = (specialHours ?? []).find((specialHour) =>
    isDateWithinRange(
      now,
      specialHour.startDate,
      specialHour.endDate ?? specialHour.startDate,
    ),
  );
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  if (currentSpecialHours !== undefined) {
    if (currentSpecialHours.isClosed === true) {
      return { isOpen: false, statusKey: "closed_today" };
    }

    return getStatusForWindow(
      currentSpecialHours.openTime,
      currentSpecialHours.closeTime,
      nowMinutes,
    );
  }

  const periods = regularHours?.periods ?? [];
  if (periods.length === 0) {
    return null;
  }

  const today = DAYS[now.getDay()];
  const todayPeriods = periods.filter((period) => period.openDay === today);

  if (todayPeriods.length === 0) {
    return { isOpen: false, statusKey: "closed_today" };
  }

  for (const period of todayPeriods) {
    const status = getStatusForWindow(
      period.openTime,
      period.closeTime,
      nowMinutes,
    );

    if (status.isOpen) {
      return status;
    }
  }

  return { isOpen: false, statusKey: "closed" };
}
