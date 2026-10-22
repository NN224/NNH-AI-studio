import { describe, expect, it } from "@jest/globals";
import { getCurrentHoursStatus } from "@/lib/profile/opening-hours";

describe("getCurrentHoursStatus", () => {
  it("treats a special closed day as closed today", () => {
    expect(
      getCurrentHoursStatus(
        {
          periods: [
            {
              openDay: "MONDAY",
              closeDay: "MONDAY",
              openTime: { hours: 9, minutes: 0 },
              closeTime: { hours: 17, minutes: 0 },
            },
          ],
        },
        [
          {
            startDate: { year: 2026, month: 3, day: 16 },
            isClosed: true,
          },
        ],
        new Date(Date.UTC(2026, 2, 16, 10, 30)),
        "UTC",
      ),
    ).toEqual({
      isOpen: false,
      statusKey: "closed_today",
    });
  });

  it("prefers special hours over the regular schedule when the day is open", () => {
    expect(
      getCurrentHoursStatus(
        {
          periods: [
            {
              openDay: "MONDAY",
              closeDay: "MONDAY",
              openTime: { hours: 9, minutes: 0 },
              closeTime: { hours: 17, minutes: 0 },
            },
          ],
        },
        [
          {
            startDate: { year: 2026, month: 3, day: 16 },
            openTime: { hours: 12, minutes: 0 },
            closeTime: { hours: 20, minutes: 0 },
          },
        ],
        new Date(Date.UTC(2026, 2, 16, 13, 15)),
        "UTC",
      ),
    ).toEqual({
      isOpen: true,
      statusKey: "closes_at",
      closeTime: { hours: 20, minutes: 0 },
    });
  });

  it("falls back to regular hours when there are no special hours for today", () => {
    expect(
      getCurrentHoursStatus(
        {
          periods: [
            {
              openDay: "MONDAY",
              closeDay: "MONDAY",
              openTime: { hours: 0, minutes: 0 },
              closeTime: { hours: 24, minutes: 0 },
            },
          ],
        },
        null,
        new Date(Date.UTC(2026, 2, 16, 8, 0)),
        "UTC",
      ),
    ).toEqual({
      isOpen: true,
      statusKey: "open_24_hours",
    });
  });
});
