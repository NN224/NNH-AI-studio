import { describe, expect, it } from "@jest/globals";
import {
  openingHoursSpecs,
  specialHoursSpecs,
} from "@/lib/assistant/reports/schema-hours";

const DAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

// Exactly how Google returns XO Club's 20:00-05:00 nights.
const XO_REGULAR = {
  periods: DAYS.flatMap((day) => [
    { openDay: day, openTime: {}, closeDay: day, closeTime: { hours: 5 } },
    {
      openDay: day,
      openTime: { hours: 20 },
      closeDay: day,
      closeTime: { hours: 24 },
    },
  ]),
};

const spec = (dayOfWeek: string, opens: string, closes: string): object => ({
  "@type": "OpeningHoursSpecification",
  dayOfWeek,
  opens,
  closes,
});

describe("openingHoursSpecs", () => {
  it("merges Google's split nights into one specification per night", () => {
    const specs = openingHoursSpecs(XO_REGULAR);
    expect(specs).toHaveLength(7);
    expect(specs).toContainEqual(spec("Saturday", "20:00", "05:00"));
    expect(specs.every((s) => s.opens === "20:00" && s.closes === "05:00")).toBe(true);
  });

  it("keeps Google's own overnight period on the opening day", () => {
    expect(
      openingHoursSpecs({
        periods: [
          {
            openDay: "SATURDAY",
            openTime: { hours: 22 },
            closeDay: "SUNDAY",
            closeTime: { hours: 4 },
          },
        ],
      }),
    ).toEqual([spec("Saturday", "22:00", "04:00")]);
  });

  it("writes a 24-hour day as 00:00-23:59, in both of Google's forms", () => {
    expect(
      openingHoursSpecs({
        periods: [
          { openDay: "MONDAY", openTime: {}, closeDay: "MONDAY", closeTime: { hours: 24 } },
          { openDay: "TUESDAY", openTime: {}, closeDay: "WEDNESDAY", closeTime: {} },
        ],
      }),
    ).toEqual([spec("Monday", "00:00", "23:59"), spec("Tuesday", "00:00", "23:59")]);
  });

  it("keeps an early-morning period that has no evening before it", () => {
    expect(
      openingHoursSpecs({
        periods: [
          { openDay: "FRIDAY", openTime: {}, closeDay: "FRIDAY", closeTime: { hours: 3 } },
        ],
      }),
    ).toEqual([spec("Friday", "00:00", "03:00")]);
  });

  it("does not merge into a following 24-hour day", () => {
    expect(
      openingHoursSpecs({
        periods: [
          { openDay: "MONDAY", openTime: { hours: 20 }, closeDay: "MONDAY", closeTime: { hours: 24 } },
          { openDay: "TUESDAY", openTime: {}, closeDay: "TUESDAY", closeTime: { hours: 24 } },
        ],
      }),
    ).toEqual([spec("Monday", "20:00", "23:59"), spec("Tuesday", "00:00", "23:59")]);
  });

  it("leaves closed days and broken periods out", () => {
    expect(
      openingHoursSpecs({
        periods: [
          {
            openDay: "FRIDAY",
            openTime: { hours: 21, minutes: 30 },
            closeDay: "SATURDAY",
            closeTime: { hours: 3 },
          },
          { openDay: "SOMEDAY", closeDay: "SOMEDAY" },
          "nonsense",
        ],
      }),
    ).toEqual([spec("Friday", "21:30", "03:00")]);
  });

  it("returns nothing for junk input", () => {
    expect(openingHoursSpecs(null)).toEqual([]);
    expect(openingHoursSpecs("all day")).toEqual([]);
    expect(openingHoursSpecs({ periods: "all day" })).toEqual([]);
  });
});

describe("specialHoursSpecs", () => {
  const today = new Date("2026-12-12T10:00:00Z");

  it("dates an overnight special period by its opening day", () => {
    expect(
      specialHoursSpecs(
        [
          {
            startDate: { year: 2027, month: 1, day: 1 },
            endDate: { year: 2027, month: 1, day: 2 },
            openTime: { hours: 20 },
            closeTime: { hours: 5 },
          },
        ],
        today,
      ),
    ).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        opens: "20:00",
        closes: "05:00",
        validFrom: "2027-01-01",
        validThrough: "2027-01-01",
      },
    ]);
  });

  it("writes a closed day as 00:00-00:00 and drops past dates", () => {
    const specs = specialHoursSpecs(
      {
        specialHourPeriods: [
          { startDate: { year: 2026, month: 12, day: 31 }, closed: true },
          { startDate: { year: 2026, month: 1, day: 1 }, isClosed: true },
          { endDate: { year: 2027, month: 1, day: 1 } },
        ],
      },
      today,
    );
    expect(specs).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        opens: "00:00",
        closes: "00:00",
        validFrom: "2026-12-31",
        validThrough: "2026-12-31",
      },
    ]);
  });

  it("returns nothing for junk input", () => {
    expect(specialHoursSpecs(null, today)).toEqual([]);
    expect(specialHoursSpecs({ specialHourPeriods: 3 }, today)).toEqual([]);
  });
});
