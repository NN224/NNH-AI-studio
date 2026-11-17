import { describe, expect, it } from "@jest/globals";
import {
  buildMonthlyReport,
  changePercent,
  monthlyReportMonths,
  type MonthlyReportFacts,
  type PerformanceMonth,
} from "@/lib/assistant/reports/monthly-report";
import {
  summaryFacts,
  verifyMonthlySummary,
} from "@/lib/assistant/reports/monthly-report-summary";
import { numbersIn } from "@/lib/assistant/reports/text-checks";
import { monthlyReportPlainText } from "@/lib/assistant/reports/monthly-report-text";
import { parseReportBody } from "@/lib/assistant/reports/types";

const perf = (overrides: Partial<PerformanceMonth> = {}): PerformanceMonth => ({
  through: "2026-10-31",
  views: 1000,
  viewsSearch: 400,
  viewsMaps: 600,
  calls: 50,
  directions: 80,
  website: 30,
  bookings: 0,
  ...overrides,
});

const facts = (
  overrides: Partial<MonthlyReportFacts> = {},
): MonthlyReportFacts => ({
  venue: "Velora",
  month: "2026-10",
  previousMonth: "2026-09",
  performance: {
    current: perf(),
    previous: perf({ through: "2026-09-30", views: 800, calls: 50 }),
  },
  reviews: {
    current: { count: 12, average: 4.583, replied: 10, lowStar: 2 },
    previous: { count: 8, average: 4.4, replied: 8, lowStar: 1 },
    rating: 4.6,
    total: 140,
  },
  posts: { current: 4, previous: 6 },
  searchTerms: {
    keywords: [
      { keyword: "clubs near me", impressions: 300 },
      { keyword: "velora dubai", impressions: 500 },
      { keyword: "hidden term", impressions: 900 },
      { keyword: "rare term", impressions: 15, isBelowThreshold: true },
    ],
    hidden: ["hidden term"],
  },
  ...overrides,
});

const row = (
  rows: ReadonlyArray<{ id: string }> | undefined,
  id: string,
): unknown => rows?.find((r) => r.id === id);

describe("monthlyReportMonths", () => {
  it("takes the last full month and the one before, in Dubai time", () => {
    const { current, previous } = monthlyReportMonths(
      new Date("2026-11-17T10:00:00Z"),
    );
    expect(current.month).toBe("2026-10");
    expect(current.firstDay).toBe("2026-10-01");
    expect(current.lastDay).toBe("2026-10-31");
    // Midnight in Dubai is 20:00 UTC the day before.
    expect(current.start.toISOString()).toBe("2026-09-30T20:00:00.000Z");
    expect(current.end.toISOString()).toBe("2026-10-31T20:00:00.000Z");
    expect(previous.month).toBe("2026-09");
    expect(previous.lastDay).toBe("2026-09-30");
  });

  it("is already in the new month in Dubai at 21:00 UTC on the last day", () => {
    // 2026-11-30 21:00 UTC is 1 December 01:00 in Dubai.
    expect(
      monthlyReportMonths(new Date("2026-11-30T21:00:00Z")).current.month,
    ).toBe("2026-11");
    expect(
      monthlyReportMonths(new Date("2026-11-30T19:00:00Z")).current.month,
    ).toBe("2026-10");
  });

  it("crosses the year change", () => {
    const jan = monthlyReportMonths(new Date("2027-01-05T08:00:00Z"));
    expect(jan.current.month).toBe("2026-12");
    expect(jan.current.lastDay).toBe("2026-12-31");
    expect(jan.previous.month).toBe("2026-11");
    const feb = monthlyReportMonths(new Date("2027-02-01T00:00:00Z"));
    expect(feb.current.month).toBe("2027-01");
    expect(feb.previous.month).toBe("2026-12");
    expect(feb.previous.start.toISOString()).toBe("2026-11-30T20:00:00.000Z");
  });

  it("knows February's length", () => {
    expect(
      monthlyReportMonths(new Date("2028-03-10T00:00:00Z")).current.lastDay,
    ).toBe("2028-02-29");
  });
});

describe("changePercent", () => {
  it("rounds to a whole percent", () => {
    expect(changePercent(1000, 800)).toBe(25);
    expect(changePercent(4, 6)).toBe(-33);
    expect(changePercent(5, 5)).toBe(0);
  });

  it("gives no percent without a previous value above zero", () => {
    expect(changePercent(10, 0)).toBeNull();
    expect(changePercent(10, null)).toBeNull();
    expect(changePercent(0, 0)).toBeNull();
  });
});

describe("buildMonthlyReport", () => {
  it("builds every section with changes", () => {
    const report = buildMonthlyReport(facts());
    expect(report).not.toBeNull();
    expect(report?.performance?.complete).toBe(true);
    expect(row(report?.performance?.rows, "views")).toEqual({
      id: "views",
      current: 1000,
      previous: 800,
      changePct: 25,
    });
    expect(row(report?.performance?.rows, "calls")).toMatchObject({
      changePct: 0,
    });
    expect(row(report?.reviews?.rows, "reviews_new")).toMatchObject({
      current: 12,
      previous: 8,
      changePct: 50,
    });
    // Rating to 1 decimal; ratings, replies and low stars carry no percent.
    expect(row(report?.reviews?.rows, "reviews_rating")).toEqual({
      id: "reviews_rating",
      current: 4.6,
      previous: 4.4,
      changePct: null,
    });
    expect(row(report?.reviews?.rows, "reviews_low")).toMatchObject({
      current: 2,
      changePct: null,
    });
    expect(report?.reviews).toMatchObject({ rating: 4.6, total: 140 });
    expect(report?.posts).toEqual({
      id: "posts",
      current: 4,
      previous: 6,
      changePct: -33,
    });
    expect(report?.written).toBeNull();
    expect(report?.writtenMissing).toBeNull();
    // The content passes its own stored-shape check.
    expect(parseReportBody("monthly_report", report)).not.toBeNull();
  });

  it("lists the top search terms without hidden ones", () => {
    const report = buildMonthlyReport(facts());
    expect(report?.searchTerms).toEqual([
      { term: "velora dubai", value: 500, below: false },
      { term: "clubs near me", value: 300, below: false },
      { term: "rare term", value: 15, below: true },
    ]);
  });

  it("keeps at most five search terms", () => {
    const keywords = Array.from({ length: 8 }, (_, i) => ({
      keyword: `term ${i}`,
      impressions: 100 - i,
    }));
    const report = buildMonthlyReport(
      facts({ searchTerms: { keywords, hidden: [] } }),
    );
    expect(report?.searchTerms?.map((t) => t.term)).toEqual([
      "term 0",
      "term 1",
      "term 2",
      "term 3",
      "term 4",
    ]);
  });

  it("shows bookings only when either month has some", () => {
    expect(
      row(buildMonthlyReport(facts())?.performance?.rows, "bookings"),
    ).toBeUndefined();
    const withBookings = buildMonthlyReport(
      facts({
        performance: {
          current: perf({ bookings: 0 }),
          previous: perf({ through: "2026-09-30", bookings: 3 }),
        },
      }),
    );
    expect(row(withBookings?.performance?.rows, "bookings")).toMatchObject({
      current: 0,
      previous: 3,
      changePct: -100,
    });
  });

  it("gives no percent when Google has not published the whole month", () => {
    const report = buildMonthlyReport(
      facts({
        performance: {
          current: perf({ through: "2026-10-28" }),
          previous: perf({ through: "2026-09-30", views: 800 }),
        },
      }),
    );
    expect(report?.performance?.complete).toBe(false);
    expect(row(report?.performance?.rows, "views")).toMatchObject({
      current: 1000,
      previous: 800,
      changePct: null,
    });
  });

  it("keeps the month when the previous month failed", () => {
    const report = buildMonthlyReport(
      facts({ performance: { current: perf(), previous: null } }),
    );
    expect(row(report?.performance?.rows, "views")).toMatchObject({
      previous: null,
      changePct: null,
    });
    expect(report?.performance?.complete).toBe(false);
  });

  it("drops only the sections that failed", () => {
    const report = buildMonthlyReport(
      facts({ performance: null, posts: null, searchTerms: null }),
    );
    expect(report?.performance).toBeNull();
    expect(report?.posts).toBeNull();
    expect(report?.searchTerms).toBeNull();
    expect(report?.reviews).not.toBeNull();
    expect(
      buildMonthlyReport(facts({ reviews: null }))?.performance,
    ).not.toBeNull();
  });

  it("returns null when performance and reviews both failed", () => {
    expect(
      buildMonthlyReport(facts({ performance: null, reviews: null })),
    ).toBe(null);
  });

  it("handles a month with no activity at all", () => {
    const zero = perf({
      through: null,
      views: 0,
      viewsSearch: 0,
      viewsMaps: 0,
      calls: 0,
      directions: 0,
      website: 0,
    });
    const report = buildMonthlyReport(
      facts({
        performance: { current: zero, previous: zero },
        reviews: {
          current: { count: 0, average: null, replied: 0, lowStar: 0 },
          previous: { count: 0, average: null, replied: 0, lowStar: 0 },
          rating: null,
          total: 0,
        },
        posts: { current: 0, previous: 0 },
        searchTerms: { keywords: [], hidden: [] },
      }),
    );
    expect(report).not.toBeNull();
    expect(row(report?.performance?.rows, "views")).toMatchObject({
      current: 0,
      changePct: null,
    });
    // No average without reviews: the row is left out, not shown as 0.
    expect(row(report?.reviews?.rows, "reviews_rating")).toBeUndefined();
    expect(report?.posts?.changePct).toBeNull();
    expect(report?.searchTerms).toEqual([]);
  });
});

describe("numbersIn", () => {
  it("reads digits, decimals and percents", () => {
    expect(numbersIn("Views rose 25% to 1000, rating 4.6.")).toEqual([
      25, 1000, 4.6,
    ]);
  });

  it("normalises Arabic-Indic digits and separators", () => {
    expect(numbersIn("ارتفعت المشاهدات ٢٥٪ إلى ١٬٢٣٤ والتقييم ٤٫٦")).toEqual([
      25, 1234, 4.6,
    ]);
    expect(numbersIn("1,234,567 views")).toEqual([1234567]);
  });
});

describe("verifyMonthlySummary", () => {
  const content = buildMonthlyReport(facts());
  if (content === null) throw new Error("fixture");
  const known = summaryFacts(content);

  it("passes facts that carry every number it may use", () => {
    expect(known).toContain("October 2026");
    expect(known).toContain("September 2026");
    expect(numbersIn(known)).not.toContain(3);
    expect(known).toContain("1000");
    expect(known).toContain("4.6");
    expect(known).not.toContain("velora dubai");
  });

  it("keeps sentences whose numbers are all in the facts", () => {
    const written = verifyMonthlySummary(
      {
        summary:
          "In October 2026 your profile was viewed 1,000 times, up 25%. You received 12 new reviews with an average of 4.6.",
        highlights: ["Calls held steady at 50."],
        nextSteps: ["Reply to the 2 reviews without a reply."],
      },
      known,
    );
    expect(written).toEqual({
      summary:
        "In October 2026 your profile was viewed 1,000 times, up 25%. You received 12 new reviews with an average of 4.6.",
      highlights: ["Calls held steady at 50."],
      nextSteps: ["Reply to the 2 reviews without a reply."],
    });
  });

  it("drops a sentence or bullet with a number not in the facts", () => {
    const written = verifyMonthlySummary(
      {
        summary:
          "Views reached 1000. That is 83% more engagement than usual. Posts fell to 4.",
        highlights: ["Replies covered 83% of reviews.", "12 new reviews."],
        nextSteps: ["Publish 3 posts a week.", "Reply to every review."],
      },
      known,
    );
    expect(written).toEqual({
      summary: "Views reached 1000. Posts fell to 4.",
      highlights: ["12 new reviews."],
      nextSteps: ["Reply to every review."],
    });
  });

  it("returns null when no sentence of the summary survives", () => {
    expect(
      verifyMonthlySummary(
        {
          summary: "Views grew 99%.",
          highlights: ["12 new reviews."],
          nextSteps: [],
        },
        known,
      ),
    ).toBeNull();
    expect(
      verifyMonthlySummary(
        { summary: "  ", highlights: [], nextSteps: [] },
        known,
      ),
    ).toBeNull();
  });

  it("strips emojis and exclamation marks and caps the lists", () => {
    const written = verifyMonthlySummary(
      {
        summary: "Great month! 🎉 Views reached 1000!",
        highlights: ["a", "b", "c", "d"],
        nextSteps: ["Post 🚀 more!", "x", "y", "z"],
      },
      known,
    );
    expect(written?.summary).toBe("Great month. Views reached 1000.");
    expect(written?.highlights).toEqual(["a", "b", "c"]);
    expect(written?.nextSteps).toEqual(["Post more", "x", "y"]);
  });

  it("accepts Arabic text with Arabic-Indic digits from the facts", () => {
    const written = verifyMonthlySummary(
      {
        summary:
          "شوهد ملفك التجاري ١٠٠٠ مرة في أكتوبر 2026. وصلتك ١٢ مراجعة جديدة.",
        highlights: [],
        nextSteps: ["رُدّ على المراجعات."],
      },
      known,
    );
    expect(written?.summary).toBe(
      "شوهد ملفك التجاري ١٠٠٠ مرة في أكتوبر 2026. وصلتك ١٢ مراجعة جديدة.",
    );
  });
});

describe("monthlyReportPlainText", () => {
  const t = Object.assign(
    (key: string, values?: Record<string, string | number>): string =>
      values === undefined ? key : `${key} ${JSON.stringify(values)}`,
    { has: (): boolean => true },
  );

  it("writes every section, a failed one as a note", () => {
    const content = buildMonthlyReport(facts({ posts: null }));
    if (content === null) throw new Error("fixture");
    const text = monthlyReportPlainText("Monthly report", content, t, "en");
    expect(text).toContain("Monthly report\nmonthly_report_heading");
    expect(text).toContain(
      "- monthly_report_row_views: 1,000 (monthly_report_col_previous: 800) +25%",
    );
    expect(text).toContain(
      "monthly_report_section_posts\nmonthly_report_section_failed",
    );
    expect(text).toContain('- rare term: search_terms_below {"count":15}');
    expect(text).not.toContain("monthly_report_written");
  });

  it("says why the written part is missing, or prints it", () => {
    const base = buildMonthlyReport(facts());
    if (base === null) throw new Error("fixture");
    expect(
      monthlyReportPlainText(
        "R",
        { ...base, writtenMissing: "no_credit" },
        t,
        "en",
      ),
    ).toContain("monthly_report_written_no_credit");
    const written = monthlyReportPlainText(
      "R",
      {
        ...base,
        written: {
          summary: "Views reached 1000.",
          highlights: ["a"],
          nextSteps: [],
        },
      },
      t,
      "en",
    );
    expect(written).toContain(
      "Views reached 1000.\n\nmonthly_report_highlights\n- a",
    );
    expect(written).not.toContain("monthly_report_next_steps");
  });
});
