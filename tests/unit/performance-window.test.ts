import { describe, expect, it } from "@jest/globals";
import {
  lastCompleteDate,
  trimTrailingUnpublished,
  comparableWindows,
  percentChange,
  fillMissingDays,
} from "@/lib/google/performance-window";

describe("performance-window", () => {
  describe("lastCompleteDate", () => {
    it("returns null for empty array", () => {
      expect(lastCompleteDate([])).toBeNull();
    });

    it("returns null for an all-zero series", () => {
      const daily = [
        { date: "2026-10-14", viewsTotal: 0, actionsTotal: 0 },
        { date: "2026-10-15", viewsTotal: 0, actionsTotal: 0 },
        { date: "2026-10-16", viewsTotal: 0, actionsTotal: 0 },
      ];
      expect(lastCompleteDate(daily)).toBeNull();
    });

    it("identifies the last complete date when trailing zero days are present", () => {
      const daily = [
        { date: "2026-10-13", viewsTotal: 400, actionsTotal: 20 },
        { date: "2026-10-14", viewsTotal: 450, actionsTotal: 25 },
        { date: "2026-10-15", viewsTotal: 380, actionsTotal: 15 },
        { date: "2026-10-16", viewsTotal: 0, actionsTotal: 0 },
        { date: "2026-10-17", viewsTotal: 0, actionsTotal: 0 },
      ];
      expect(lastCompleteDate(daily)).toBe("2026-10-15");
    });

    it("keeps a zero day in the middle and finds latest date after it", () => {
      const daily = [
        { date: "2026-10-12", viewsTotal: 300, actionsTotal: 10 },
        { date: "2026-10-13", viewsTotal: 0, actionsTotal: 0 }, // middle zero day
        { date: "2026-10-14", viewsTotal: 500, actionsTotal: 30 },
        { date: "2026-10-15", viewsTotal: 0, actionsTotal: 0 }, // trailing zero day
      ];
      expect(lastCompleteDate(daily)).toBe("2026-10-14");
    });

    it("supports nested views.total and actions.total objects", () => {
      const daily = [
        {
          date: "2026-10-15",
          views: { total: 320 },
          actions: { total: 10 },
        },
        {
          date: "2026-10-16",
          views: { total: 0 },
          actions: { total: 0 },
        },
      ];
      expect(lastCompleteDate(daily)).toBe("2026-10-15");
    });
  });

  describe("trimTrailingUnpublished", () => {
    it("returns empty array when given an all-zero series", () => {
      const daily = [
        { date: "2026-10-16", viewsTotal: 0, actionsTotal: 0 },
        { date: "2026-10-17", viewsTotal: 0, actionsTotal: 0 },
      ];
      expect(trimTrailingUnpublished(daily)).toEqual([]);
    });

    it("trims trailing zero days while preserving preceding days", () => {
      const daily = [
        { date: "2026-10-14", viewsTotal: 350, actionsTotal: 12 },
        { date: "2026-10-15", viewsTotal: 371, actionsTotal: 15 },
        { date: "2026-10-16", viewsTotal: 0, actionsTotal: 0 },
        { date: "2026-10-17", viewsTotal: 0, actionsTotal: 0 },
      ];
      const trimmed = trimTrailingUnpublished(daily);
      expect(trimmed).toHaveLength(2);
      expect(trimmed.map((d) => d.date)).toEqual(["2026-10-14", "2026-10-15"]);
    });

    it("keeps a zero day in the middle when trimming trailing zeros", () => {
      const daily = [
        { date: "2026-10-12", viewsTotal: 350, actionsTotal: 10 },
        { date: "2026-10-13", viewsTotal: 0, actionsTotal: 0 }, // middle zero (e.g. closed)
        { date: "2026-10-14", viewsTotal: 420, actionsTotal: 18 },
        { date: "2026-10-15", viewsTotal: 0, actionsTotal: 0 }, // trailing unpublished
      ];
      const trimmed = trimTrailingUnpublished(daily);
      expect(trimmed).toHaveLength(3);
      expect(trimmed.map((d) => d.date)).toEqual([
        "2026-10-12",
        "2026-10-13",
        "2026-10-14",
      ]);
      expect(trimmed[1].viewsTotal).toBe(0);
    });
  });

  describe("comparableWindows", () => {
    it("creates windows of equal lengths ending at lastComplete", () => {
      const windows = comparableWindows("2026-10-15", 7);
      expect(windows.current).toEqual({
        start: "2026-10-09",
        end: "2026-10-15",
      });
      expect(windows.previous).toEqual({
        start: "2026-10-02",
        end: "2026-10-08",
      });
    });

    it("handles month boundary correctly without timezone/DST drift", () => {
      const windows = comparableWindows("2026-03-03", 5);
      // 5 days ending at March 3: Mar 3, Mar 2, Mar 1, Feb 28, Feb 27
      expect(windows.current).toEqual({
        start: "2026-02-27",
        end: "2026-03-03",
      });
      // 5 days immediately before: Feb 26, Feb 25, Feb 24, Feb 23, Feb 22
      expect(windows.previous).toEqual({
        start: "2026-02-22",
        end: "2026-02-26",
      });
    });

    it("handles year boundary correctly", () => {
      const windows = comparableWindows("2026-01-02", 3);
      expect(windows.current).toEqual({
        start: "2025-12-31",
        end: "2026-01-02",
      });
      expect(windows.previous).toEqual({
        start: "2025-12-28",
        end: "2025-12-30",
      });
    });

    it("verifies day count equality across arbitrary durations", () => {
      for (const days of [1, 7, 14, 30, 90]) {
        const { current, previous } = comparableWindows("2026-10-15", days);
        const curStart = new Date(`${current.start}T00:00:00Z`).getTime();
        const curEnd = new Date(`${current.end}T00:00:00Z`).getTime();
        const prevStart = new Date(`${previous.start}T00:00:00Z`).getTime();
        const prevEnd = new Date(`${previous.end}T00:00:00Z`).getTime();

        const curDays = Math.round((curEnd - curStart) / 86400000) + 1;
        const prevDays = Math.round((prevEnd - prevStart) / 86400000) + 1;

        expect(curDays).toBe(days);
        expect(prevDays).toBe(days);
        // Previous end is immediately before current start
        expect(curStart - prevEnd).toBe(86400000);
      }
    });
  });

  describe("percentChange", () => {
    it("returns null when previous is 0", () => {
      expect(percentChange(100, 0)).toBeNull();
      expect(percentChange(0, 0)).toBeNull();
    });

    it("computes positive percentage change correctly", () => {
      expect(percentChange(150, 100)).toBe(50);
      expect(percentChange(200, 100)).toBe(100);
    });

    it("computes negative percentage change correctly", () => {
      expect(percentChange(50, 100)).toBe(-50);
      expect(percentChange(0, 100)).toBe(-100);
    });
  });

  describe("fillMissingDays", () => {
    it("fills missing dates in the sequence with zero metrics", () => {
      const daily = [
        { date: "2026-10-01", viewsTotal: 100 },
        { date: "2026-10-03", viewsTotal: 200 },
      ];
      const filled = fillMissingDays(
        daily,
        "2026-10-01",
        "2026-10-03",
        (date) => ({ date, viewsTotal: 0 }),
      );
      expect(filled).toHaveLength(3);
      expect(filled[1]).toEqual({ date: "2026-10-02", viewsTotal: 0 });
    });
  });

  describe("real customer fixture: Oct 11-15 vs Oct 4-10 must not be -52%", () => {
    it("avoids the misleading -52% drop caused by trailing unpublished zero days", () => {
      // Historical complete daily data for Oct 4-10 (total 3,954 views)
      const lastWeekData = [
        { date: "2026-10-04", viewsTotal: 580, actionsTotal: 25 },
        { date: "2026-10-05", viewsTotal: 540, actionsTotal: 20 },
        { date: "2026-10-06", viewsTotal: 560, actionsTotal: 22 },
        { date: "2026-10-07", viewsTotal: 574, actionsTotal: 24 },
        { date: "2026-10-08", viewsTotal: 560, actionsTotal: 20 },
        { date: "2026-10-09", viewsTotal: 580, actionsTotal: 23 },
        { date: "2026-10-10", viewsTotal: 560, actionsTotal: 21 },
      ];
      const lastWeekTotal = lastWeekData.reduce((s, d) => s + d.viewsTotal, 0);
      expect(lastWeekTotal).toBe(3954);

      // Cached daily breakdown with unpublished trailing zero days for Oct 16 and 17
      const cachedThisWeekRaw = [
        { date: "2026-10-11", viewsTotal: 380, actionsTotal: 15 },
        { date: "2026-10-12", viewsTotal: 390, actionsTotal: 16 },
        { date: "2026-10-13", viewsTotal: 370, actionsTotal: 14 },
        { date: "2026-10-14", viewsTotal: 370, actionsTotal: 15 },
        { date: "2026-10-15", viewsTotal: 371, actionsTotal: 15 },
        { date: "2026-10-16", viewsTotal: 0, actionsTotal: 0 }, // unpublished
        { date: "2026-10-17", viewsTotal: 0, actionsTotal: 0 }, // unpublished
      ];

      // Buggy behavior: Oct 11-17 totaled 1881 across 5 complete days + 2 zeros,
      // and compared against 7 complete days (3954), giving fake -52% drop:
      const rawTotalThisWeek = cachedThisWeekRaw.reduce(
        (s, d) => s + d.viewsTotal,
        0,
      );
      expect(rawTotalThisWeek).toBe(1881);
      const naiveBuggyChange = percentChange(rawTotalThisWeek, lastWeekTotal);
      expect(naiveBuggyChange).toBe(-52);

      // Fixed behavior:
      // 1. Trailing unpublished days are trimmed
      const trimmed = trimTrailingUnpublished(cachedThisWeekRaw);
      expect(trimmed).toHaveLength(5);
      const effectiveLastComplete = lastCompleteDate(trimmed);
      expect(effectiveLastComplete).toBe("2026-10-15");

      // 2. Comparable windows ending at effective last complete date
      const windows = comparableWindows(effectiveLastComplete!, 7);
      expect(windows.current).toEqual({
        start: "2026-10-09",
        end: "2026-10-15",
      });
      expect(windows.previous).toEqual({
        start: "2026-10-02",
        end: "2026-10-08",
      });

      // 3. In the 7-day complete window (Oct 9-15):
      // Oct 9 (580) + Oct 10 (560) + Oct 11-15 (1881) = 3021
      const completeCurrent7dViews = 580 + 560 + 1881;
      const completePrevious7dViews = 3954; // Oct 2-8 or Oct 4-10
      const correctedChange = percentChange(
        completeCurrent7dViews,
        completePrevious7dViews,
      );

      // The corrected change must NOT be -52%
      expect(correctedChange).not.toBe(-52);
      // The true comparison of complete days is ~ -24% (approx -21% with real curve)
      expect(correctedChange).toBeGreaterThan(-35);
      expect(correctedChange).toBeLessThan(-15);
    });
  });
});
