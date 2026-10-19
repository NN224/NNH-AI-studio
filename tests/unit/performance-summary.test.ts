import { describe, expect, it } from "@jest/globals";
import { calculatePerformanceSummary } from "@/lib/google/performance-summary";
import type { PeriodComparison } from "@/lib/google/types/performance";

describe("calculatePerformanceSummary", () => {
  it("calculates totals and percentage changes correctly across metrics", () => {
    const mockComparison: PeriodComparison = {
      currentPeriod: {
        periodStart: new Date("2026-10-10T00:00:00.000Z"),
        periodEnd: new Date("2026-10-16T00:00:00.000Z"),
        views: {
          total: 150,
          search_desktop: 40,
          search_mobile: 60,
          maps_desktop: 20,
          maps_mobile: 30,
        },
        actions: {
          total: 45,
          calls: 15,
          directions: 20,
          website: 10,
          bookings: 0,
        },
        dailyBreakdown: [],
      },
      previousPeriod: {
        periodStart: new Date("2026-10-03T00:00:00.000Z"),
        periodEnd: new Date("2026-10-09T00:00:00.000Z"),
        views: {
          total: 100,
          search_desktop: 30,
          search_mobile: 40,
          maps_desktop: 15,
          maps_mobile: 15,
        },
        actions: {
          total: 30,
          calls: 10,
          directions: 10,
          website: 10,
          bookings: 0,
        },
        dailyBreakdown: [],
      },
      changes: {
        views: {
          total: 50,
          maps_desktop: 33,
          maps_mobile: 100,
          search_desktop: 33,
          search_mobile: 50,
        },
        actions: {
          total: 50,
          calls: 50,
          website: 0,
          directions: 100,
          bookings: null,
        },
      },
      trend: "up",
    };

    const summary = calculatePerformanceSummary(mockComparison);

    // Profile views (total: 150 vs 100 => +50%)
    expect(summary.profileViews.total).toBe(150);
    expect(summary.profileViews.changePercent).toBe(50);

    // Search views: 40+60=100 vs 30+40=70 => (100-70)/70 * 100 = 43%
    expect(summary.searchViews.total).toBe(100);
    expect(summary.searchViews.changePercent).toBe(43);

    // Maps views: 20+30=50 vs 15+15=30 => (50-30)/30 * 100 = 67%
    expect(summary.mapsViews.total).toBe(50);
    expect(summary.mapsViews.changePercent).toBe(67);

    // Calls: 15 vs 10 => +50%
    expect(summary.calls.total).toBe(15);
    expect(summary.calls.changePercent).toBe(50);

    // Directions: 20 vs 10 => +100%
    expect(summary.directionRequests.total).toBe(20);
    expect(summary.directionRequests.changePercent).toBe(100);

    // Website clicks: 10 vs 10 => 0%
    expect(summary.websiteClicks.total).toBe(10);
    expect(summary.websiteClicks.changePercent).toBe(0);

    // Date ranges
    expect(summary.currentPeriod.start).toBe("2026-10-10");
    expect(summary.currentPeriod.end).toBe("2026-10-16");
    expect(summary.previousPeriod.start).toBe("2026-10-03");
    expect(summary.previousPeriod.end).toBe("2026-10-09");

    // Note about Google data delay
    expect(summary.note).toContain("2 days");
  });

  it("handles zero values in previous period by returning null changePercent", () => {
    const mockComparison: PeriodComparison = {
      currentPeriod: {
        periodStart: new Date("2026-10-10T00:00:00.000Z"),
        periodEnd: new Date("2026-10-16T00:00:00.000Z"),
        views: {
          total: 50,
          search_desktop: 25,
          search_mobile: 25,
          maps_desktop: 0,
          maps_mobile: 0,
        },
        actions: {
          total: 5,
          calls: 5,
          directions: 0,
          website: 0,
          bookings: 0,
        },
        dailyBreakdown: [],
      },
      previousPeriod: {
        periodStart: new Date("2026-10-03T00:00:00.000Z"),
        periodEnd: new Date("2026-10-09T00:00:00.000Z"),
        views: {
          total: 0,
          search_desktop: 0,
          search_mobile: 0,
          maps_desktop: 0,
          maps_mobile: 0,
        },
        actions: {
          total: 0,
          calls: 0,
          directions: 0,
          website: 0,
          bookings: 0,
        },
        dailyBreakdown: [],
      },
      changes: {
        views: {
          total: null,
          maps_desktop: null,
          maps_mobile: null,
          search_desktop: null,
          search_mobile: null,
        },
        actions: {
          total: null,
          calls: null,
          website: null,
          directions: null,
          bookings: null,
        },
      },
      trend: "stable",
    };

    const summary = calculatePerformanceSummary(mockComparison);

    expect(summary.profileViews.total).toBe(50);
    expect(summary.profileViews.changePercent).toBeNull();
    expect(summary.calls.total).toBe(5);
    expect(summary.calls.changePercent).toBeNull();
  });
});
