import { toMetricsComparison } from "@/lib/insights/performance-verdict";
import { explainMetrics } from "@/lib/overview/explain-metrics";
import { performanceVerdict } from "@/lib/overview/hub-verdicts";

const views = (total: number) => ({
  maps_desktop: 0,
  maps_mobile: 0,
  search_desktop: 0,
  search_mobile: total,
  total,
});
const actions = { calls: 0, website: 0, directions: 0, bookings: 0, total: 0 };
const changes = {
  views: {
    total: -30,
    maps_desktop: null,
    maps_mobile: null,
    search_desktop: null,
    search_mobile: -30,
  },
  actions: {
    total: null,
    calls: null,
    website: null,
    directions: null,
    bookings: null,
  },
};
const facts = {
  daysSinceLastPost: 20,
  postsLast7: 0,
  postsPrev7: 0,
  newLowStarReviews7: 0,
  unrepliedLowStar: 0,
};

describe("Performance verdict for a selected period", () => {
  it("has no comparison without the previous period", () => {
    expect(toMetricsComparison({ views: views(70), actions })).toBeNull();
  });

  it("explains a 30-day drop with the real posting fact and flags it", () => {
    const comparison = toMetricsComparison({
      views: views(70),
      actions,
      previousPeriod: { views: views(100), actions },
      changes,
    });
    const { views: explained } = explainMetrics(comparison, facts, [], "loc");
    expect(explained.changePct).toBe(-30);
    expect(explained.reason?.key).toBe("reason_no_post_days");
    expect(explained.action?.href).toBe("/dashboard/locations/loc/posts");
    expect(performanceVerdict(explained.changePct)).toBe("attention");
    expect(performanceVerdict(-10)).toBe("good");
  });
});
