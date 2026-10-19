/**
 * Brief Schedule Service
 *
 * Scheduling helpers for weekly briefs:
 * - Every Monday at 07:00 Asia/Dubai (03:00 UTC)
 */

const DUBAI_TIMEZONE = "Asia/Dubai";

const weekdayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: DUBAI_TIMEZONE,
  weekday: "short",
});

const dubaiPartsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: DUBAI_TIMEZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
  hourCycle: "h23",
  weekday: "short",
});

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/**
 * Returns true when the date in the Asia/Dubai timezone is a Monday.
 */
export function isWeeklyBriefDay(now: Date): boolean {
  return weekdayFormatter.format(now) === "Mon";
}

/**
 * Calculates the next Monday 07:00 Asia/Dubai as an absolute Date.
 * If today is Monday before 07:00 Dubai, returns today's 07:00 Dubai Date.
 */
export function nextWeeklyBriefDate(now: Date): Date {
  const parts = dubaiPartsFormatter.formatToParts(now);
  let weekdayStr = "";
  let year = 0;
  let month = 0;
  let day = 0;
  let hour = 0;

  for (const part of parts) {
    if (part.type === "weekday") weekdayStr = part.value;
    else if (part.type === "year") year = parseInt(part.value, 10);
    else if (part.type === "month") month = parseInt(part.value, 10);
    else if (part.type === "day") day = parseInt(part.value, 10);
    else if (part.type === "hour") hour = parseInt(part.value, 10);
  }

  const dayOfWeek = WEEKDAY_INDEX[weekdayStr] ?? 0;
  let daysToAdd: number;
  if (dayOfWeek === 1) {
    // Monday: if before 07:00 Dubai, run today; otherwise next Monday
    daysToAdd = hour < 7 ? 0 : 7;
  } else {
    // Sun (0) -> 1, Tue (2) -> 6, Wed (3) -> 5, Thu (4) -> 4, Fri (5) -> 3, Sat (6) -> 2
    daysToAdd = (8 - dayOfWeek) % 7;
  }

  // 07:00 in Asia/Dubai (UTC+4) is exactly 03:00 UTC
  return new Date(Date.UTC(year, month - 1, day + daysToAdd, 3, 0, 0, 0));
}
