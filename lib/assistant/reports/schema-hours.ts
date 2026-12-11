// lib/assistant/reports/schema-hours.ts
// Google profile hours as schema.org OpeningHoursSpecification. Google stores a night that runs
// past midnight as two same-day periods; schema.org and Google's guide want one specification.
type Json = Record<string, unknown>;

const DAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
] as const;
const END_OF_DAY = 24 * 60;

interface Period {
  day: number;
  open: number;
  close: number;
  /** Closes on the next day (Google's own overnight form). */
  overnight: boolean;
}

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const dayIndex = (value: unknown): number =>
  DAYS.indexOf(String(value) as (typeof DAYS)[number]);

const dayName = (index: number): string =>
  DAYS[index].charAt(0) + DAYS[index].slice(1).toLowerCase();

/** Google's TimeOfDay in minutes; a missing field is 0, as Google omits zeros. */
function minutes(time: unknown): number {
  const value = isObject(time) ? time : {};
  const hours = typeof value.hours === "number" ? value.hours : 0;
  const mins = typeof value.minutes === "number" ? value.minutes : 0;
  return hours * 60 + mins;
}

function clock(total: number): string {
  if (total >= END_OF_DAY) return "23:59";
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function toPeriod(raw: unknown): Period | null {
  if (!isObject(raw)) return null;
  const day = dayIndex(raw.openDay);
  if (day < 0) return null;
  const closeDay = raw.closeDay === undefined ? day : dayIndex(raw.closeDay);
  const open = minutes(raw.openTime);
  const close = minutes(raw.closeTime);
  if (closeDay === (day + 1) % 7) {
    // Closing at 00:00 the next day is the same as closing at the end of this day.
    return close === 0
      ? { day, open, close: END_OF_DAY, overnight: false }
      : { day, open, close, overnight: true };
  }
  if (closeDay !== day || open >= close || close > END_OF_DAY) return null;
  return { day, open, close, overnight: false };
}

const spec = (day: number, open: number, close: number): Json => ({
  "@type": "OpeningHoursSpecification",
  dayOfWeek: dayName(day),
  opens: clock(open),
  closes: clock(close),
});

/** Regular hours, one specification per opening; a split night is merged onto its opening day. */
export function openingHoursSpecs(regularHours: unknown): Json[] {
  const raw = isObject(regularHours) ? regularHours.periods : null;
  if (!Array.isArray(raw)) return [];
  const periods = raw
    .map(toPeriod)
    .filter((p): p is Period => p !== null)
    .sort((a, b) => a.day - b.day || a.open - b.open);
  const fromMidnight = (p: Period): boolean =>
    !p.overnight && p.open === 0 && p.close < END_OF_DAY;
  // Pair every evening that ends at midnight with the next day's early-morning period first,
  // so Sunday night can claim Monday's 00:00 period before Monday is written.
  const tails = new Map<Period, Period>();
  for (const p of periods) {
    if (p.overnight || p.open === 0 || p.close !== END_OF_DAY) continue;
    const tail = periods.find(
      (q) => q.day === (p.day + 1) % 7 && fromMidnight(q) && ![...tails.values()].includes(q),
    );
    if (tail !== undefined) tails.set(p, tail);
  }
  const consumed = new Set(tails.values());
  return periods
    .filter((p) => !consumed.has(p))
    .map((p) => spec(p.day, p.open, tails.get(p)?.close ?? p.close));
}

function isoDate(value: unknown): string | null {
  if (!isObject(value)) return null;
  const { year, month, day } = value;
  if (typeof year !== "number" || typeof month !== "number" || typeof day !== "number") {
    return null;
  }
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Special (holiday) hours from today on, dated by their opening day as Google's guide shows. */
export function specialHoursSpecs(specialHours: unknown, today: Date): Json[] {
  const raw = isObject(specialHours)
    ? specialHours.specialHourPeriods
    : specialHours;
  if (!Array.isArray(raw)) return [];
  const todayIso = today.toISOString().slice(0, 10);
  return raw
    .filter(isObject)
    .flatMap((period) => {
      const date = isoDate(period.startDate);
      if (date === null || date < todayIso) return [];
      const closed = period.closed === true || period.isClosed === true;
      return [
        {
          "@type": "OpeningHoursSpecification",
          opens: closed ? "00:00" : clock(minutes(period.openTime)),
          closes: closed ? "00:00" : clock(minutes(period.closeTime)),
          validFrom: date,
          validThrough: date,
        },
      ];
    })
    .sort((a, b) => a.validFrom.localeCompare(b.validFrom));
}
