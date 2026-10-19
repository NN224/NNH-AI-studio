import { describe, expect, it } from "@jest/globals";
import {
  toGooglePeriods,
  fromGooglePeriods,
  isOpenAt,
  isOvernightPeriod,
  getCurrentHoursStatus,
} from "@/lib/profile/opening-hours";

describe("opening-hours helper", () => {
  describe("toGooglePeriods", () => {
    it("converts 20:00-03:00 Friday to closeDay SATURDAY", () => {
      const editorDays = {
        FRIDAY: {
          isOpen: true,
          periods: [{ open: "20:00", close: "03:00" }],
        },
      };

      const periods = toGooglePeriods(editorDays);
      expect(periods).toEqual([
        {
          openDay: "FRIDAY",
          openTime: { hours: 20, minutes: 0 },
          closeDay: "SATURDAY",
          closeTime: { hours: 3, minutes: 0 },
        },
      ]);
    });

    it("converts Saturday 22:00-04:00 to closeDay SUNDAY (wrapping Saturday to Sunday)", () => {
      const editorDays = {
        SATURDAY: {
          isOpen: true,
          periods: [{ open: "22:00", close: "04:00" }],
        },
      };

      const periods = toGooglePeriods(editorDays);
      expect(periods).toEqual([
        {
          openDay: "SATURDAY",
          openTime: { hours: 22, minutes: 0 },
          closeDay: "SUNDAY",
          closeTime: { hours: 4, minutes: 0 },
        },
      ]);
    });

    it("converts 09:00-17:00 to the same day", () => {
      const editorDays = {
        MONDAY: {
          isOpen: true,
          periods: [{ open: "09:00", close: "17:00" }],
        },
      };

      const periods = toGooglePeriods(editorDays);
      expect(periods).toEqual([
        {
          openDay: "MONDAY",
          openTime: { hours: 9, minutes: 0 },
          closeDay: "MONDAY",
          closeTime: { hours: 17, minutes: 0 },
        },
      ]);
    });

    it("keeps 20:00-24:00 on the same day with hours 24", () => {
      const editorDays = {
        SUNDAY: {
          isOpen: true,
          periods: [{ open: "20:00", close: "24:00" }],
        },
      };

      const periods = toGooglePeriods(editorDays);
      expect(periods).toEqual([
        {
          openDay: "SUNDAY",
          openTime: { hours: 20, minutes: 0 },
          closeDay: "SUNDAY",
          closeTime: { hours: 24, minutes: 0 },
        },
      ]);
    });
  });

  describe("fromGooglePeriods & round trip", () => {
    it("round trips real two-periods-per-day venue shape unchanged", () => {
      const realVenueData = [
        {
          openDay: "SUNDAY",
          openTime: { hours: 0, minutes: 0 },
          closeDay: "SUNDAY",
          closeTime: { hours: 5, minutes: 0 },
        },
        {
          openDay: "SUNDAY",
          openTime: { hours: 20, minutes: 0 },
          closeDay: "SUNDAY",
          closeTime: { hours: 24, minutes: 0 },
        },
      ];

      const editorState = fromGooglePeriods(realVenueData);
      expect(editorState.SUNDAY).toEqual({
        isOpen: true,
        periods: [
          { open: "00:00", close: "05:00" },
          { open: "20:00", close: "24:00" },
        ],
      });

      const roundTrip = toGooglePeriods(editorState);
      expect(roundTrip).toEqual(realVenueData);
    });

    it("round trips an overnight period (Friday 20:00-03:00) unchanged", () => {
      const overnightData = [
        {
          openDay: "FRIDAY",
          openTime: { hours: 20, minutes: 0 },
          closeDay: "SATURDAY",
          closeTime: { hours: 3, minutes: 0 },
        },
      ];

      const editorState = fromGooglePeriods(overnightData);
      expect(editorState.FRIDAY).toEqual({
        isOpen: true,
        periods: [{ open: "20:00", close: "03:00" }],
      });
      // Saturday should remain closed/empty
      expect(editorState.SATURDAY).toEqual({
        isOpen: false,
        periods: [],
      });

      const roundTrip = toGooglePeriods(editorState);
      expect(roundTrip).toEqual(overnightData);
    });
  });

  describe("isOpenAt", () => {
    it("returns true for Saturday 01:30 Dubai on a Friday 20:00-03:00 period and false for Saturday 04:00", () => {
      const periods = [
        {
          openDay: "FRIDAY",
          openTime: { hours: 20, minutes: 0 },
          closeDay: "SATURDAY",
          closeTime: { hours: 3, minutes: 0 },
        },
      ];

      // Saturday 2026-10-24 01:30 in Asia/Dubai (UTC+4)
      const sat0130Dubai = new Date("2026-10-24T01:30:00+04:00");
      expect(isOpenAt(periods, sat0130Dubai, "Asia/Dubai")).toBe(true);

      // Saturday 2026-10-24 04:00 in Asia/Dubai (UTC+4)
      const sat0400Dubai = new Date("2026-10-24T04:00:00+04:00");
      expect(isOpenAt(periods, sat0400Dubai, "Asia/Dubai")).toBe(false);
    });

    it("returns true on Friday 22:00 Dubai for a Friday 20:00-03:00 period", () => {
      const periods = [
        {
          openDay: "FRIDAY",
          openTime: { hours: 20, minutes: 0 },
          closeDay: "SATURDAY",
          closeTime: { hours: 3, minutes: 0 },
        },
      ];

      const fri2200Dubai = new Date("2026-10-23T22:00:00+04:00");
      expect(isOpenAt(periods, fri2200Dubai, "Asia/Dubai")).toBe(true);
    });
  });

  describe("isOvernightPeriod", () => {
    it("detects overnight periods correctly", () => {
      expect(isOvernightPeriod("20:00", "03:00")).toBe(true);
      expect(isOvernightPeriod("22:00", "04:00")).toBe(true);
      expect(isOvernightPeriod("09:00", "17:00")).toBe(false);
      expect(isOvernightPeriod("20:00", "24:00")).toBe(false);
      expect(isOvernightPeriod("00:00", "24:00")).toBe(false);
    });
  });

  describe("getCurrentHoursStatus", () => {
    it("reports open and closes_at 03:00 for Saturday 01:30 Dubai on Friday 20:00-03:00", () => {
      const status = getCurrentHoursStatus(
        {
          periods: [
            {
              openDay: "FRIDAY",
              openTime: { hours: 20, minutes: 0 },
              closeDay: "SATURDAY",
              closeTime: { hours: 3, minutes: 0 },
            },
          ],
        },
        null,
        new Date("2026-10-24T01:30:00+04:00"),
        "Asia/Dubai",
      );

      expect(status).toEqual({
        isOpen: true,
        statusKey: "closes_at",
        closeTime: { hours: 3, minutes: 0 },
      });
    });
  });
});
