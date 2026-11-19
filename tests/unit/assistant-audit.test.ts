import { describe, expect, it } from "@jest/globals";
import { buildAudit, type AuditInput } from "@/lib/assistant/reports/audit";
import { auditPlainText } from "@/lib/assistant/reports/audit-text";
import { parseReportBody } from "@/lib/assistant/reports/types";
import type { AuditReportContent } from "@/lib/assistant/reports/types";

const EMPTY: AuditInput = {
  completeness: null,
  photoCount: null,
  reviews: null,
  posts: null,
  listings: null,
  performance: null,
  searchTerms: null,
};

const ALL_GOOD: AuditInput = {
  completeness: {
    percentage: 100,
    gaps: [],
    done: [
      "name",
      "primary_category",
      "phone",
      "website",
      "hours",
      "logo",
      "cover",
      "photos",
    ],
  },
  photoCount: 12,
  reviews: { total: 80, rating: 4.6, unreplied: 0, unrepliedLowStar: 0 },
  posts: { daysSinceLastPost: 3 },
  listings: { done: 7, total: 7 },
  performance: { views: 900, changePct: 4 },
  searchTerms: [{ keyword: "night club", inProfile: true, brand: false }],
};

const area = (content: AuditReportContent, id: string) =>
  content.areas.find((a) => a.id === id);
const ids = (content: AuditReportContent, id: string): string[] =>
  area(content, id)?.findings.map((f) => f.id) ?? [];

describe("buildAudit", () => {
  it("returns no areas and no completeness when every source failed", () => {
    expect(buildAudit(EMPTY)).toEqual({ completeness: null, areas: [] });
  });

  it("marks a venue in good shape as good everywhere, never as a fix", () => {
    const audit = buildAudit(ALL_GOOD);
    expect(audit.completeness).toBe(100);
    const severities = audit.areas.flatMap((a) =>
      a.findings.map((f) => f.severity),
    );
    expect(severities).not.toContain("high");
    expect(severities).not.toContain("medium");
    expect(audit.areas.map((a) => a.id)).toEqual([
      "profile",
      "reviews",
      "posts",
      "photos",
      "listings",
      "performance",
    ]);
    // The name check has no row: it is never a gap.
    expect(ids(audit, "profile")).toEqual([
      "primary_category_ok",
      "phone_ok",
      "website_ok",
      "hours_ok",
    ]);
    expect(ids(audit, "photos")).toEqual(["logo_ok", "cover_ok", "photos_ok"]);
  });

  it("splits profile gaps into details and photos, important as high", () => {
    const audit = buildAudit({
      ...EMPTY,
      completeness: {
        percentage: 40,
        gaps: [
          { id: "phone", severity: "important" },
          { id: "photos_few", severity: "suggested" },
          { id: "social", severity: "suggested" },
          { id: "logo", severity: "suggested" },
        ],
        done: ["hours"],
      },
      photoCount: 2,
    });
    expect(area(audit, "profile")?.findings).toEqual([
      {
        id: "phone",
        severity: "high",
        params: {},
        action: { kind: "tab", tab: "profile" },
      },
      {
        id: "social",
        severity: "medium",
        params: {},
        action: { kind: "tab", tab: "profile" },
      },
      { id: "hours_ok", severity: "good", params: {} },
    ]);
    expect(area(audit, "photos")?.findings.map((f) => f.id)).toEqual([
      "photos_few",
      "logo",
    ]);
    expect(area(audit, "photos")?.findings[0].params).toEqual({ count: 2 });
  });

  it("makes unanswered 1-3 star reviews high and other unanswered medium", () => {
    const low = buildAudit({
      ...EMPTY,
      reviews: { total: 120, rating: 4.1, unreplied: 50, unrepliedLowStar: 5 },
    });
    expect(area(low, "reviews")?.findings).toEqual([
      {
        id: "unreplied_low",
        severity: "high",
        params: { count: 50, low: 5 },
        action: { kind: "tab", tab: "reviews" },
      },
      {
        id: "rating",
        severity: "info",
        params: { rating: "4.1", count: 120 },
      },
    ]);

    const other = buildAudit({
      ...EMPTY,
      reviews: { total: 10, rating: 4.8, unreplied: 3, unrepliedLowStar: 0 },
    });
    expect(ids(other, "reviews")).toEqual(["unreplied", "rating"]);
    expect(area(other, "reviews")?.findings[0].severity).toBe("medium");
  });

  it("states that a venue with no reviews has none, without a rating row", () => {
    const audit = buildAudit({
      ...EMPTY,
      reviews: { total: 0, rating: null, unreplied: 0, unrepliedLowStar: 0 },
    });
    expect(area(audit, "reviews")?.findings).toEqual([
      { id: "no_reviews", severity: "info", params: {} },
    ]);
  });

  it("uses the 7-day posts threshold of the Posts and Overview verdicts", () => {
    const at = (days: number | null) =>
      area(
        buildAudit({ ...EMPTY, posts: { daysSinceLastPost: days } }),
        "posts",
      )?.findings[0];
    expect(at(7)).toEqual({
      id: "posts_recent_ok",
      severity: "good",
      params: { days: 7 },
    });
    expect(at(12)).toEqual({
      id: "posts_stale",
      severity: "medium",
      params: { days: 12 },
      action: { kind: "chat", prompt: "write_post" },
    });
    expect(at(null)?.id).toBe("posts_never");
  });

  it("reports other platforms as a fact, not a problem", () => {
    const audit = buildAudit({ ...EMPTY, listings: { done: 2, total: 7 } });
    expect(area(audit, "listings")?.findings).toEqual([
      {
        id: "listings_some",
        severity: "info",
        params: { done: 2, total: 7 },
        action: { kind: "tab", tab: "listings" },
      },
    ]);
    expect(
      buildAudit({ ...EMPTY, listings: { done: 0, total: 0 } }).areas,
    ).toEqual([]);
  });

  it("uses the Overview views verdict: a drop of more than 10% needs attention", () => {
    const at = (changePct: number | null) =>
      area(
        buildAudit({ ...EMPTY, performance: { views: 500, changePct } }),
        "performance",
      )?.findings[0];
    expect(at(-25)).toEqual({
      id: "views_down",
      severity: "medium",
      params: { views: 500, percent: 25 },
      action: { kind: "tab", tab: "performance" },
    });
    expect(at(-10)).toEqual({
      id: "views_steady",
      severity: "good",
      params: { views: 500, change: "-10%" },
    });
    expect(at(12)?.params).toEqual({ views: 500, change: "+12%" });
    expect(at(null)).toEqual({
      id: "views",
      severity: "info",
      params: { views: 500 },
    });
  });

  it("lists search terms missing from the profile as information", () => {
    const audit = buildAudit({
      ...EMPTY,
      searchTerms: [
        { keyword: "club dubai", inProfile: true, brand: false },
        { keyword: "velora dubai", inProfile: false, brand: true },
        { keyword: "ladies night", inProfile: false, brand: false },
        { keyword: "rooftop", inProfile: false, brand: false },
      ],
    });
    // The venue's own name is neither listed nor counted.
    expect(area(audit, "performance")?.findings).toEqual([
      {
        id: "terms_missing",
        severity: "info",
        params: { missing: 2, count: 3, terms: "ladies night · rooftop" },
        action: { kind: "tab", tab: "profile" },
      },
    ]);
  });

  it("has no search terms finding when every term is the venue's own name", () => {
    const audit = buildAudit({
      ...EMPTY,
      performance: { views: null, changePct: null },
      searchTerms: [{ keyword: "velora dubai", inProfile: false, brand: true }],
    });
    expect(area(audit, "performance")).toBeUndefined();
  });

  it("drops a performance source with no data but keeps the other", () => {
    const audit = buildAudit({
      ...EMPTY,
      performance: { views: null, changePct: null },
      searchTerms: [],
    });
    expect(audit.areas).toEqual([]);
  });

  it("orders findings high, medium, info, good inside an area", () => {
    const audit = buildAudit({
      ...EMPTY,
      completeness: {
        percentage: 50,
        gaps: [
          { id: "social", severity: "suggested" },
          { id: "website", severity: "important" },
        ],
        done: ["phone"],
      },
    });
    expect(area(audit, "profile")?.findings.map((f) => f.severity)).toEqual([
      "high",
      "medium",
      "good",
    ]);
  });

  it("produces content the stored-report parser accepts", () => {
    const content = buildAudit(ALL_GOOD);
    expect(parseReportBody("audit", content)).toEqual({
      kind: "audit",
      content,
    });
  });
});

describe("auditPlainText", () => {
  const t = Object.assign(
    (key: string, values?: Record<string, string | number>): string =>
      values === undefined ? key : `${key}${JSON.stringify(values)}`,
    { has: (key: string): boolean => key !== "audit_findings.retired_id" },
  );

  it("puts completeness and the counts first, then each area with its rows", () => {
    const content: AuditReportContent = {
      completeness: 80,
      areas: [
        {
          id: "posts",
          findings: [
            { id: "posts_stale", severity: "medium", params: { days: 12 } },
            { id: "retired_id", severity: "info", params: {} },
          ],
        },
      ],
    };
    expect(auditPlainText("Profile audit", content, t)).toBe(
      [
        "Profile audit",
        'audit_completeness{"percent":80} · audit_count_medium{"count":1} · audit_count_info{"count":1}',
        'audit_area_posts\n- audit_severity_medium: audit_findings.posts_stale{"days":12}',
      ].join("\n\n"),
    );
  });
});
