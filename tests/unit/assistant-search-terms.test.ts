import { describe, expect, it } from "@jest/globals";
import {
  buildSearchTerms,
  lastFullMonths,
  SEARCH_TERMS_LIMITS,
  type SearchTermsInput,
} from "@/lib/assistant/reports/search-terms";
import { searchTermsPlainText } from "@/lib/assistant/reports/search-terms-text";
import type { AuditTranslate } from "@/lib/assistant/reports/audit-text";
import { parseReportBody } from "@/lib/assistant/reports/types";

const PROFILE: SearchTermsInput["profile"] = {
  description:
    "Velora is the night club Business Bay knows for its Tuesday ladies night.",
  categories: ["Night club"],
  postTexts: [],
};

const base = (months: SearchTermsInput["months"]): SearchTermsInput => ({
  months,
  hidden: [],
  profile: PROFILE,
});

const OCT: SearchTermsInput["months"][number] = {
  month: "2026-10",
  keywords: [
    { keyword: "night club business bay", impressions: 400, group: "relevant" },
    { keyword: "ladies night dubai", impressions: 120, group: "relevant" },
    { keyword: "clubs near me", impressions: 90 },
    { keyword: "rival club", impressions: 60, group: "competitor" },
    { keyword: "rooftop bar", impressions: 15, isBelowThreshold: true },
  ],
};

const SEP: SearchTermsInput["months"][number] = {
  month: "2026-09",
  keywords: [
    { keyword: "night club business bay", impressions: 300 },
    { keyword: "ladies night dubai", impressions: 150 },
    { keyword: "clubs near me", impressions: 90 },
    { keyword: "rooftop bar", impressions: 40 },
  ],
};

describe("lastFullMonths", () => {
  it("returns the three months before the current one, newest first", () => {
    expect(lastFullMonths(new Date("2026-11-17T10:00:00Z"), 3)).toEqual([
      { year: 2026, month: 10 },
      { year: 2026, month: 9 },
      { year: 2026, month: 8 },
    ]);
  });

  it("crosses the year boundary", () => {
    expect(lastFullMonths(new Date("2027-02-03T00:00:00Z"), 3)).toEqual([
      { year: 2027, month: 1 },
      { year: 2026, month: 12 },
      { year: 2026, month: 11 },
    ]);
  });
});

describe("buildSearchTerms", () => {
  it("returns null when no month has a visible term", () => {
    expect(buildSearchTerms(base([]))).toBeNull();
    const allHidden = {
      ...base([SEP]),
      hidden: SEP.keywords.map((k) => k.keyword),
    };
    expect(buildSearchTerms(allHidden)).toBeNull();
  });

  it("lists the latest month and compares it with the month before", () => {
    const report = buildSearchTerms(base([SEP, OCT]));
    expect(report?.month).toBe("2026-10");
    expect(report?.compared).toBe("2026-09");
    const byTerm = new Map(report?.terms.map((t) => [t.term, t]));
    expect(byTerm.get("night club business bay")?.move).toBe("up");
    expect(byTerm.get("ladies night dubai")?.move).toBe("down");
    expect(byTerm.get("clubs near me")?.move).toBe("same");
    expect(byTerm.get("rival club")?.move).toBe("new");
  });

  it("never computes a movement from a threshold value", () => {
    const report = buildSearchTerms(base([SEP, OCT]));
    const rooftop = report?.terms.find((t) => t.term === "rooftop bar");
    expect(rooftop).toMatchObject({ value: 15, below: true, move: null });
  });

  it("has no movement and no new terms when the month before is missing", () => {
    const aug = { ...SEP, month: "2026-08" };
    const report = buildSearchTerms(base([aug, OCT]));
    expect(report?.compared).toBeNull();
    expect(report?.terms.every((t) => t.move === null)).toBe(true);
    expect(report?.newTerms).toEqual([]);
  });

  it("falls back to an older month when the latest has no data", () => {
    const report = buildSearchTerms(base([SEP]));
    expect(report?.month).toBe("2026-09");
    expect(report?.compared).toBeNull();
  });

  it("leaves out hidden terms the way the Performance tab does", () => {
    const report = buildSearchTerms({
      ...base([SEP, OCT]),
      hidden: ["  Clubs Near Me "],
    });
    expect(report?.terms.map((t) => t.term)).not.toContain("clubs near me");
  });

  it("marks terms written in the profile and keeps the tab's group", () => {
    const report = buildSearchTerms(base([SEP, OCT]));
    const byTerm = new Map(report?.terms.map((t) => [t.term, t]));
    expect(byTerm.get("night club business bay")?.inProfile).toBe(true);
    expect(byTerm.get("clubs near me")?.inProfile).toBe(false);
    expect(byTerm.get("rival club")?.group).toBe("competitor");
    expect(byTerm.get("clubs near me")?.group).toBeNull();
  });

  it("suggests using only terms not in the profile and not competitor or irrelevant", () => {
    const report = buildSearchTerms(base([SEP, OCT]));
    expect(report?.toUse).toEqual([
      "ladies night dubai",
      "clubs near me",
      "rooftop bar",
    ]);
    expect(report?.newTerms).toEqual(["rival club"]);
  });

  it("never suggests the venue's own name and stores it as brand", () => {
    const withName = {
      ...OCT,
      keywords: [
        {
          keyword: "velora guest list",
          impressions: 500,
          group: "brand" as const,
        },
        ...OCT.keywords,
      ],
    };
    const report = buildSearchTerms(base([SEP, withName]));
    expect(report?.terms[0]).toMatchObject({
      term: "velora guest list",
      inProfile: false,
      group: "brand",
    });
    expect(report?.toUse).not.toContain("velora guest list");
    expect(parseReportBody("search_terms", report)).toEqual({
      kind: "search_terms",
      content: report,
    });
  });

  it("caps the list", () => {
    const many = {
      month: "2026-10",
      keywords: Array.from({ length: 40 }, (_, i) => ({
        keyword: `term ${i}`,
        impressions: 100 - i,
      })),
    };
    const report = buildSearchTerms(base([many]));
    expect(report?.terms).toHaveLength(SEARCH_TERMS_LIMITS.maxTerms);
    expect(report?.toUse.length).toBeLessThanOrEqual(
      SEARCH_TERMS_LIMITS.maxToUse,
    );
  });

  it("produces content the stored-report schema accepts", () => {
    const content = buildSearchTerms(base([SEP, OCT]));
    expect(parseReportBody("search_terms", content)).toEqual({
      kind: "search_terms",
      content,
    });
  });
});

describe("searchTermsPlainText", () => {
  const t = Object.assign(
    (key: string, values?: Record<string, string | number>): string =>
      values === undefined ? key : `${key} ${JSON.stringify(values)}`,
    { has: () => true },
  ) as AuditTranslate;

  it("writes every listed term with its number or threshold", () => {
    const content = buildSearchTerms(base([SEP, OCT]));
    if (content === null) throw new Error("expected a report");
    const text = searchTermsPlainText("Search terms", content, t, "en");
    expect(text).toContain("night club business bay");
    expect(text).toContain("search_terms_below");
    expect(text.startsWith("Search terms")).toBe(true);
  });
});
