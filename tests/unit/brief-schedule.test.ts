import { describe, expect, it } from "@jest/globals";
import {
  isWeeklyBriefDay,
  nextWeeklyBriefDate,
} from "@/lib/services/brief-schedule";

describe("brief-schedule", () => {
  describe("isWeeklyBriefDay", () => {
    it("returns false on Sunday before the Dubai date boundary", () => {
      // 2026-10-18 19:59:59Z is Sunday 23:59:59 in Dubai (UTC+4)
      const sundayNight = new Date("2026-10-18T19:59:59.000Z");
      expect(isWeeklyBriefDay(sundayNight)).toBe(false);
    });

    it("returns true on Sunday UTC crossing midnight into Monday Dubai time", () => {
      // 2026-10-18 20:00:00Z is Monday 00:00:00 in Dubai (UTC+4)
      const mondayMidnight = new Date("2026-10-18T20:00:00.000Z");
      expect(isWeeklyBriefDay(mondayMidnight)).toBe(true);

      // 2026-10-18 21:00:00Z is Monday 01:00:00 in Dubai (UTC+4)
      const mondayEarly = new Date("2026-10-18T21:00:00.000Z");
      expect(isWeeklyBriefDay(mondayEarly)).toBe(true);
    });

    it("returns true throughout Monday Dubai time", () => {
      // Monday 07:00 in Dubai is 03:00 UTC
      const briefRunTime = new Date("2026-10-19T03:00:00.000Z");
      expect(isWeeklyBriefDay(briefRunTime)).toBe(true);

      // Monday 23:59:59 in Dubai is 19:59:59 UTC
      const mondayEnd = new Date("2026-10-19T19:59:59.000Z");
      expect(isWeeklyBriefDay(mondayEnd)).toBe(true);
    });

    it("returns false when Monday crosses midnight into Tuesday Dubai time", () => {
      // 2026-10-19 20:00:00Z is Tuesday 00:00:00 in Dubai (UTC+4)
      const tuesdayMidnight = new Date("2026-10-19T20:00:00.000Z");
      expect(isWeeklyBriefDay(tuesdayMidnight)).toBe(false);

      // Tuesday 07:00 in Dubai is 03:00 UTC
      const tuesdayMorning = new Date("2026-10-20T03:00:00.000Z");
      expect(isWeeklyBriefDay(tuesdayMorning)).toBe(false);
    });
  });

  describe("nextWeeklyBriefDate", () => {
    it("returns today at 07:00 Dubai when now is Monday before 07:00 Dubai", () => {
      // 2026-10-18 21:00:00Z is Monday 01:00 Dubai -> should schedule for 2026-10-19 07:00 Dubai (03:00 UTC)
      const mondayEarly = new Date("2026-10-18T21:00:00.000Z");
      const nextDate = nextWeeklyBriefDate(mondayEarly);
      expect(nextDate.toISOString()).toBe("2026-10-19T03:00:00.000Z");

      // 2026-10-19 02:59:59Z is Monday 06:59:59 Dubai (just before 7 AM)
      const justBefore7 = new Date("2026-10-19T02:59:59.000Z");
      expect(nextWeeklyBriefDate(justBefore7).toISOString()).toBe(
        "2026-10-19T03:00:00.000Z",
      );
    });

    it("returns next Monday at 07:00 Dubai when now is Monday at or after 07:00 Dubai", () => {
      // 2026-10-19 03:00:00Z is Monday 07:00:00 Dubai (exact run time)
      const at7Am = new Date("2026-10-19T03:00:00.000Z");
      expect(nextWeeklyBriefDate(at7Am).toISOString()).toBe(
        "2026-10-26T03:00:00.000Z",
      );

      // 2026-10-19 12:00:00Z is Monday 16:00:00 Dubai
      const mondayAfternoon = new Date("2026-10-19T12:00:00.000Z");
      expect(nextWeeklyBriefDate(mondayAfternoon).toISOString()).toBe(
        "2026-10-26T03:00:00.000Z",
      );
    });

    it("returns upcoming Monday 07:00 Dubai when called on Sunday", () => {
      // Sunday Oct 18 at 12:00 UTC (16:00 Dubai) -> Monday Oct 19 07:00 Dubai (03:00 UTC)
      const sunday = new Date("2026-10-18T12:00:00.000Z");
      expect(nextWeeklyBriefDate(sunday).toISOString()).toBe(
        "2026-10-19T03:00:00.000Z",
      );
    });

    it("returns next Monday 07:00 Dubai when called on Tuesday or later in the week", () => {
      // Tuesday Oct 20 at 07:00 Dubai (03:00 UTC) -> Monday Oct 26 07:00 Dubai (03:00 UTC)
      const tuesday = new Date("2026-10-20T03:00:00.000Z");
      expect(nextWeeklyBriefDate(tuesday).toISOString()).toBe(
        "2026-10-26T03:00:00.000Z",
      );

      // Saturday Oct 24 at 10:00 UTC -> Monday Oct 26 03:00 UTC
      const saturday = new Date("2026-10-24T10:00:00.000Z");
      expect(nextWeeklyBriefDate(saturday).toISOString()).toBe(
        "2026-10-26T03:00:00.000Z",
      );
    });

    it("correctly rolls over across month boundaries", () => {
      // Friday Oct 30, 2026 -> next Monday is Nov 02, 2026
      const lateOctober = new Date("2026-10-30T10:00:00.000Z");
      expect(nextWeeklyBriefDate(lateOctober).toISOString()).toBe(
        "2026-11-02T03:00:00.000Z",
      );
    });
  });
});
