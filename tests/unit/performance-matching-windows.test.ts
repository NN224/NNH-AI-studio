import { describe, expect, it } from "@jest/globals";
import { processSearchKeywords } from "@/lib/google/performance-service";
import {
  getPerformancePeriodWindows,
  getPeriodDays,
  comparableWindows,
} from "@/lib/google/performance-summary";
import type { SearchKeywordCount } from "@/lib/google/types/performance";

describe("Performance Keywords Threshold Handling", () => {
  it("keeps below-threshold keywords at 15 impressions with isBelowThreshold: true, excluding them from totalImpressions", () => {
    const rawCounts: SearchKeywordCount[] = [
      {
        searchKeyword: "ac repair dubai",
        insightsValue: { value: "100" },
      },
      {
        searchKeyword: "emergency hvac",
        insightsValue: { threshold: "15" }, // Under Google privacy threshold
      },
      {
        searchKeyword: "air conditioning service",
        insightsValue: { value: "50" },
      },
      {
        searchKeyword: "duct cleaning near me",
        insightsValue: { threshold: "15" }, // Under Google privacy threshold
      },
    ];

    const result = processSearchKeywords(rawCounts, 2026, 10);

    // Total impressions must only sum non-threshold keywords: 100 + 50 = 150
    expect(result.totalImpressions).toBe(150);
    expect(result.keywordCount).toBe(4);
    expect(result.month).toBe("2026-10");

    // Keywords should be sorted by impressions descending: 100, 50, 15, 15
    expect(result.keywords[0].keyword).toBe("ac repair dubai");
    expect(result.keywords[0].impressions).toBe(100);
    expect(result.keywords[0].isBelowThreshold).toBeUndefined();
    expect(result.keywords[0].percentage).toBe(67); // Math.round(100 / 150 * 100)
    expect(result.keywords[0].rank).toBe(1);

    expect(result.keywords[1].keyword).toBe("air conditioning service");
    expect(result.keywords[1].impressions).toBe(50);
    expect(result.keywords[1].isBelowThreshold).toBeUndefined();
    expect(result.keywords[1].percentage).toBe(33); // Math.round(50 / 150 * 100)
    expect(result.keywords[1].rank).toBe(2);

    // Below-threshold keywords: impressions 15 for sorting, isBelowThreshold true, percentage 0
    const belowThresholdItems = result.keywords.filter((k) => k.isBelowThreshold);
    expect(belowThresholdItems).toHaveLength(2);

    for (const kw of belowThresholdItems) {
      expect(kw.impressions).toBe(15);
      expect(kw.isBelowThreshold).toBe(true);
      expect(kw.percentage).toBe(0);
      expect(kw.rank).toBeGreaterThanOrEqual(3);
    }
  });

  it("handles case where all returned keywords are below threshold", () => {
    const rawCounts: SearchKeywordCount[] = [
      {
        searchKeyword: "rare keyword 1",
        insightsValue: { threshold: "15" },
      },
      {
        searchKeyword: "rare keyword 2",
        insightsValue: { threshold: "15" },
      },
    ];

    const result = processSearchKeywords(rawCounts, 2026, 9);

    // When all are below threshold, totalImpressions is 0
    expect(result.totalImpressions).toBe(0);
    expect(result.keywordCount).toBe(2);
    expect(result.keywords[0].impressions).toBe(15);
    expect(result.keywords[0].isBelowThreshold).toBe(true);
    expect(result.keywords[0].percentage).toBe(0);
    expect(result.keywords[1].impressions).toBe(15);
    expect(result.keywords[1].isBelowThreshold).toBe(true);
    expect(result.keywords[1].percentage).toBe(0);
  });

  it("ignores zero-impression items without threshold", () => {
    const rawCounts: SearchKeywordCount[] = [
      {
        searchKeyword: "zero count",
        insightsValue: { value: "0" },
      },
      {
        searchKeyword: "valid keyword",
        insightsValue: { value: "30" },
      },
    ];

    const result = processSearchKeywords(rawCounts, 2026, 8);
    expect(result.keywordCount).toBe(1);
    expect(result.keywords[0].keyword).toBe("valid keyword");
    expect(result.totalImpressions).toBe(30);
  });
});

describe("Performance Range Calculation: Series Window Equals Comparison Window", () => {
  const periods = ["7d", "30d", "90d"] as const;
  const lastCompleteDate = "2026-10-18";

  it.each(periods)(
    "proves series window equals comparison window for period %s",
    (period) => {
      const days = getPeriodDays(period);

      // Comparison window calculated by performance comparison
      const comparisonWindows = comparableWindows(lastCompleteDate, days);

      // Series window calculated for chart/breakdown using single-source window helper
      const seriesWindows = getPerformancePeriodWindows(lastCompleteDate, period);

      // The series window for the chart must exactly equal the comparison current period
      expect(seriesWindows.current.start).toBe(comparisonWindows.current.start);
      expect(seriesWindows.current.end).toBe(comparisonWindows.current.end);
      expect(seriesWindows.current.end).toBe(lastCompleteDate);

      // Verify exact day count spanning the current period
      const startMs = new Date(`${seriesWindows.current.start}T00:00:00Z`).getTime();
      const endMs = new Date(`${seriesWindows.current.end}T00:00:00Z`).getTime();
      const dayCount = Math.round((endMs - startMs) / (24 * 60 * 60 * 1000)) + 1;
      expect(dayCount).toBe(days);

      // Verify exact day count spanning the previous period
      const prevStartMs = new Date(`${comparisonWindows.previous.start}T00:00:00Z`).getTime();
      const prevEndMs = new Date(`${comparisonWindows.previous.end}T00:00:00Z`).getTime();
      const prevDayCount = Math.round((prevEndMs - prevStartMs) / (24 * 60 * 60 * 1000)) + 1;
      expect(prevDayCount).toBe(days);

      // Verify previous period is contiguous immediately before current period
      expect(startMs - prevEndMs).toBe(24 * 60 * 60 * 1000);
    },
  );

  it("verifies 7-day window dates correctly for anchor 2026-10-18", () => {
    const windows = getPerformancePeriodWindows("2026-10-18", "7d");
    expect(windows.current).toEqual({
      start: "2026-10-12",
      end: "2026-10-18",
    });
    expect(windows.previous).toEqual({
      start: "2026-10-05",
      end: "2026-10-11",
    });
  });

  it("verifies 30-day window dates correctly for anchor 2026-10-18", () => {
    const windows = getPerformancePeriodWindows("2026-10-18", "30d");
    expect(windows.current).toEqual({
      start: "2026-09-19",
      end: "2026-10-18",
    });
    expect(windows.previous).toEqual({
      start: "2026-08-20",
      end: "2026-09-18",
    });
  });

  it("verifies 90-day window dates correctly for anchor 2026-10-18", () => {
    const windows = getPerformancePeriodWindows("2026-10-18", "90d");
    expect(windows.current).toEqual({
      start: "2026-07-21",
      end: "2026-10-18",
    });
    expect(windows.previous).toEqual({
      start: "2026-04-22",
      end: "2026-07-20",
    });
  });
});
