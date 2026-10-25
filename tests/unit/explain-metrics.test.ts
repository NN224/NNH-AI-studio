import type { AuditSignal } from "@/lib/audit/signals";
import { percentChange } from "@/lib/google/performance-window";
import type {
  AggregatedMetrics,
  PeriodComparison,
} from "@/lib/google/types/performance";
import {
  explainMetrics,
  type OverviewFacts,
} from "@/lib/overview/explain-metrics";

interface PeriodNumbers {
  viewsTotal: number;
  searchDesktop: number;
  searchMobile: number;
  calls: number;
  directions: number;
}

function makeAggregated(nums: PeriodNumbers): AggregatedMetrics {
  const mapsViews = Math.max(
    0,
    nums.viewsTotal - nums.searchDesktop - nums.searchMobile,
  );
  return {
    periodStart: new Date("2026-10-18T00:00:00Z"),
    periodEnd: new Date("2026-10-24T00:00:00Z"),
    views: {
      maps_desktop: mapsViews,
      maps_mobile: 0,
      search_desktop: nums.searchDesktop,
      search_mobile: nums.searchMobile,
      total: nums.viewsTotal,
    },
    actions: {
      calls: nums.calls,
      website: 0,
      directions: nums.directions,
      bookings: 0,
      total: nums.calls + nums.directions,
    },
    dailyBreakdown: [],
  };
}

function makeComparison(
  current: Partial<PeriodNumbers>,
  previous: Partial<PeriodNumbers>,
): PeriodComparison {
  const cur: PeriodNumbers = {
    viewsTotal: 1000,
    searchDesktop: 300,
    searchMobile: 400,
    calls: 50,
    directions: 80,
    ...current,
  };
  const prev: PeriodNumbers = {
    viewsTotal: 1000,
    searchDesktop: 300,
    searchMobile: 400,
    calls: 50,
    directions: 80,
    ...previous,
  };
  return {
    currentPeriod: makeAggregated(cur),
    previousPeriod: makeAggregated(prev),
    changes: {
      views: {
        total: percentChange(cur.viewsTotal, prev.viewsTotal),
        maps_desktop: 0,
        maps_mobile: 0,
        search_desktop: percentChange(cur.searchDesktop, prev.searchDesktop),
        search_mobile: percentChange(cur.searchMobile, prev.searchMobile),
      },
      actions: {
        total: percentChange(
          cur.calls + cur.directions,
          prev.calls + prev.directions,
        ),
        calls: percentChange(cur.calls, prev.calls),
        website: null,
        directions: percentChange(cur.directions, prev.directions),
        bookings: null,
      },
    },
    trend: "stable",
  };
}

function makeFacts(overrides: Partial<OverviewFacts> = {}): OverviewFacts {
  return {
    locationId: "loc-1",
    daysSinceLastPost: 2,
    postsLast7: 2,
    postsPrev7: 2,
    newLowStarReviews7: 0,
    unrepliedLowStar: 0,
    hasPhone: true,
    ...overrides,
  };
}

function makeSignal(
  id: string,
  severity: AuditSignal["severity"],
  extra: Partial<AuditSignal> = {},
): AuditSignal {
  return {
    id,
    severity,
    daysSince: null,
    value: null,
    ratio: null,
    ...extra,
  };
}

describe("explainMetrics", () => {
  it("returns null values and no reasons when comparison is null", () => {
    const result = explainMetrics(null, makeFacts({ daysSinceLastPost: 20 }), [
      makeSignal("hours-set", "critical"),
    ]);

    expect(result).toEqual({
      views: { value: null, previous: null, changePct: null },
      searches: { value: null, previous: null, changePct: null },
      calls: { value: null, previous: null, changePct: null },
      directions: { value: null, previous: null, changePct: null },
    });
  });

  it("never attaches reasons to rising, flat, zero-baseline, or rounding-to-zero metrics", () => {
    const comparison = makeComparison(
      {
        viewsTotal: 1200,
        searchDesktop: 250,
        searchMobile: 250,
        calls: 999,
        directions: 15,
      },
      {
        viewsTotal: 1000,
        searchDesktop: 200,
        searchMobile: 300,
        calls: 1000,
        directions: 0,
      },
    );

    const result = explainMetrics(
      comparison,
      makeFacts({
        daysSinceLastPost: 14,
        newLowStarReviews7: 3,
        unrepliedLowStar: 4,
        hasPhone: false,
      }),
      [makeSignal("hours-set", "critical")],
    );

    expect(result.views.changePct).toBe(20);
    expect(result.views.reason).toBeUndefined();
    expect(result.searches.changePct).toBe(0);
    expect(result.searches.reason).toBeUndefined();
    expect(Object.is(result.calls.changePct, 0)).toBe(true);
    expect(result.calls.reason).toBeUndefined();
    expect(result.directions.changePct).toBeNull();
    expect(result.directions.reason).toBeUndefined();
  });

  it("explains dropped views and searches with reason_no_post_days when last post was 7+ days ago", () => {
    const comparison = makeComparison(
      { viewsTotal: 1446, searchDesktop: 300, searchMobile: 500 },
      { viewsTotal: 1522, searchDesktop: 400, searchMobile: 600 },
    );
    const facts = makeFacts({
      daysSinceLastPost: 9,
      postsLast7: 0,
      postsPrev7: 1,
    });

    const result = explainMetrics(comparison, facts, []);

    expect(result.views).toEqual({
      value: 1446,
      previous: 1522,
      changePct: -5,
      reason: { key: "reason_no_post_days", values: { days: 9 } },
      action: {
        labelKey: "action_post",
        href: "/dashboard/locations/loc-1/posts",
      },
    });
    expect(result.searches).toEqual({
      value: 800,
      previous: 1000,
      changePct: -20,
      reason: { key: "reason_no_post_days", values: { days: 9 } },
      action: {
        labelKey: "action_post",
        href: "/dashboard/locations/loc-1/posts",
      },
    });
  });

  it("explains dropped views with reason_no_posts_yet or reason_posting_slowed", () => {
    const comparison = makeComparison(
      { viewsTotal: 800 },
      { viewsTotal: 1000 },
    );

    const neverPosted = explainMetrics(
      comparison,
      makeFacts({ daysSinceLastPost: null, postsLast7: 0, postsPrev7: 0 }),
      [],
    );
    expect(neverPosted.views.reason).toEqual({ key: "reason_no_posts_yet" });

    const slowed = explainMetrics(
      comparison,
      makeFacts({ daysSinceLastPost: 2, postsLast7: 1, postsPrev7: 3 }),
      [],
    );
    expect(slowed.views.reason).toEqual({
      key: "reason_posting_slowed",
      values: { current: 1, previous: 3 },
    });
  });

  it("falls back to newLowStarReviews7, hours-set, or last-post signal for dropped views", () => {
    const comparison = makeComparison(
      { viewsTotal: 850 },
      { viewsTotal: 1000 },
    );

    const fromReviews = explainMetrics(
      comparison,
      makeFacts({ newLowStarReviews7: 2 }),
      [makeSignal("hours-set", "critical")],
    );
    expect(fromReviews.views.reason).toEqual({
      key: "reason_new_low_star",
      values: { count: 2 },
    });
    expect(fromReviews.views.action).toEqual({
      labelKey: "action_reply_reviews",
      href: "/dashboard/locations/loc-1/reviews",
    });

    const fromHours = explainMetrics(comparison, makeFacts(), [
      makeSignal("hours-set", "critical"),
    ]);
    expect(fromHours.views.reason).toEqual({ key: "reason_hours_missing" });
    expect(fromHours.views.action).toEqual({
      labelKey: "action_fix_hours",
      href: "/dashboard/locations/loc-1/profile#hours",
    });

    const fromSignalOnly = explainMetrics(
      comparison,
      null,
      [makeSignal("last-post", "warning", { daysSince: 18 })],
      "loc-9",
    );
    expect(fromSignalOnly.views.reason).toEqual({
      key: "reason_no_post_days",
      values: { days: 18 },
    });
    expect(fromSignalOnly.views.action?.href).toBe(
      "/dashboard/locations/loc-9/posts",
    );
  });

  it("applies phone -> hours -> low-star review priority to calls without leaking phone to directions", () => {
    const comparison = makeComparison(
      { calls: 30, directions: 70 },
      { calls: 50, directions: 100 },
    );

    const missingPhone = explainMetrics(
      comparison,
      makeFacts({ hasPhone: false }),
      [],
    );
    expect(missingPhone.calls.reason).toEqual({ key: "reason_phone_missing" });
    expect(missingPhone.calls.action).toEqual({
      labelKey: "action_add_phone",
      href: "/dashboard/locations/loc-1/profile#basic-info",
    });
    expect(missingPhone.directions.reason).toBeUndefined();

    const unreplied = explainMetrics(
      comparison,
      makeFacts({ unrepliedLowStar: 3 }),
      [],
    );
    expect(unreplied.calls.reason).toEqual({
      key: "reason_unreplied_low_star",
      values: { count: 3 },
    });
    expect(unreplied.directions.reason).toEqual({
      key: "reason_unreplied_low_star",
      values: { count: 3 },
    });
  });

  it("never guesses when metrics drop and all facts and audit signals are healthy", () => {
    const comparison = makeComparison(
      {
        viewsTotal: 800,
        searchDesktop: 200,
        searchMobile: 250,
        calls: 35,
        directions: 60,
      },
      {
        viewsTotal: 1000,
        searchDesktop: 300,
        searchMobile: 300,
        calls: 50,
        directions: 80,
      },
    );

    const result = explainMetrics(comparison, makeFacts(), [
      makeSignal("hours-set", "ok"),
      makeSignal("last-post", "ok", { daysSince: 2 }),
      makeSignal("negative-unreplied", "ok", { value: 0 }),
    ]);

    expect(result.views.changePct).toBe(-20);
    expect(result.views.reason).toBeUndefined();
    expect(result.views.action).toBeUndefined();
    expect(result.searches.reason).toBeUndefined();
    expect(result.calls.reason).toBeUndefined();
    expect(result.directions.reason).toBeUndefined();
  });
});
