import {
  auditVerdict,
  performanceVerdict,
  pickAssistantTopic,
  postsVerdict,
  profileVerdict,
  replyRatePercent,
  reviewsVerdict,
  summarizeVerdicts,
} from "@/lib/overview/hub-verdicts";
import { buildDailySeries } from "@/lib/overview/performance-series";
import type { AuditSignal } from "@/lib/audit/signals";
import type { PeriodComparison } from "@/lib/google/types/performance";

const signal = (severity: AuditSignal["severity"]): AuditSignal => ({
  id: "x",
  severity,
  daysSince: null,
  value: null,
  ratio: null,
});

describe("hub verdicts", () => {
  it("reviews: good only with nothing unreplied", () => {
    expect(reviewsVerdict(0)).toBe("good");
    expect(reviewsVerdict(1)).toBe("attention");
  });

  it("posts: good at 7 days or less, stale or unknown otherwise", () => {
    expect(postsVerdict(7)).toBe("good");
    expect(postsVerdict(8)).toBe("attention");
    expect(postsVerdict(null)).toBe("attention");
  });

  it("profile: good only with no important gap", () => {
    expect(profileVerdict(0)).toBe("good");
    expect(profileVerdict(1)).toBe("attention");
  });

  it("audit: attention on any critical or warning", () => {
    expect(auditVerdict([signal("ok"), signal("unknown")])).toBe("good");
    expect(auditVerdict([signal("ok"), signal("warning")])).toBe("attention");
  });

  it("performance: attention only past a 10% drop", () => {
    expect(performanceVerdict(-10)).toBe("good");
    expect(performanceVerdict(-11)).toBe("attention");
    expect(performanceVerdict(null)).toBe("good");
  });

  it("summarizes and computes reply rate", () => {
    expect(summarizeVerdicts(["good", "attention", "attention"])).toEqual({
      needs: 2,
      fine: 1,
    });
    expect(replyRatePercent(0, 0)).toBeNull();
    expect(replyRatePercent(145, 33)).toBe(77);
  });

  it("assistant topic goes from most to least urgent", () => {
    const base = {
      unrepliedLowStar: 0,
      unreplied: 0,
      daysSinceLastPost: 1,
      profileGaps: 0,
    };
    expect(
      pickAssistantTopic({ ...base, unrepliedLowStar: 2, unreplied: 5 }),
    ).toBe("reply_low_star");
    expect(pickAssistantTopic({ ...base, unreplied: 5 })).toBe("reply_reviews");
    expect(pickAssistantTopic({ ...base, daysSinceLastPost: 9 })).toBe(
      "write_post",
    );
    expect(pickAssistantTopic({ ...base, profileGaps: 2 })).toBe(
      "fill_profile",
    );
    expect(pickAssistantTopic(base)).toBe("general");
  });
});

describe("buildDailySeries", () => {
  it("joins previous and current windows in date order", () => {
    const day = (date: string, v: number, a: number) => ({
      date,
      views: { total: v },
      actions: { total: a },
    });
    const comparison = {
      previousPeriod: { dailyBreakdown: [day("2026-10-01", 1, 2)] },
      currentPeriod: { dailyBreakdown: [day("2026-10-02", 3, 4)] },
    } as unknown as PeriodComparison;
    expect(buildDailySeries(comparison)).toEqual([
      { date: "2026-10-01", views: 1, actions: 2 },
      { date: "2026-10-02", views: 3, actions: 4 },
    ]);
  });
});
