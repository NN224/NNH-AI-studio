// lib/assistant/reports/audit.ts
// The "Profile audit" report: what is in good shape and what to fix, computed from facts the
// tabs already show. Pure, no AI. Thresholds are the tabs' own; a fact with no threshold in
// the codebase is reported as "info", never graded.
import {
  postsVerdict,
  performanceVerdict,
  reviewsVerdict,
} from "@/lib/overview/hub-verdicts";
import type { ProfileGap } from "@/lib/profile/completeness";
import {
  AUDIT_AREA_IDS,
  AUDIT_SEVERITIES,
  type AuditAreaId,
  type AuditFinding,
  type AuditReportContent,
} from "./types";

export interface AuditInput {
  /** The one profile completeness model; null when it could not be loaded. */
  completeness: {
    percentage: number;
    gaps: ReadonlyArray<Pick<ProfileGap, "id" | "severity">>;
    done: readonly string[];
  } | null;
  /** Gallery photos as the completeness model counts them. */
  photoCount: number | null;
  /** Rating and total as Google reports them; unreplied counts as the Overview shows them. */
  reviews: {
    total: number;
    rating: number | null;
    unreplied: number;
    unrepliedLowStar: number;
  } | null;
  posts: { daysSinceLastPost: number | null } | null;
  listings: { done: number; total: number } | null;
  /** The Overview's 7-day views and change (percent, rounded). */
  performance: { views: number | null; changePct: number | null } | null;
  /** The top search terms of the Performance tab and whether each appears in the profile. */
  /** brand: the venue's own name, never advised to add and not counted. */
  searchTerms: ReadonlyArray<{
    keyword: string;
    inProfile: boolean;
    brand: boolean;
  }> | null;
}

/** Completeness checks shown under Photos; everything else is under Profile details. */
const PHOTO_CHECKS: ReadonlySet<string> = new Set(["logo", "cover", "photos"]);
const PHOTO_GAPS: ReadonlySet<string> = new Set([
  ...PHOTO_CHECKS,
  "photos_few",
]);
/** The name check is never a gap, so it gets no row. */
const SILENT_CHECKS: ReadonlySet<string> = new Set(["name"]);
const MAX_LISTED_TERMS = 3;

const finding = (
  id: string,
  severity: AuditFinding["severity"],
  params: AuditFinding["params"] = {},
  action?: AuditFinding["action"],
): AuditFinding =>
  action === undefined
    ? { id, severity, params }
    : { id, severity, params, action };

function completenessFindings(
  input: AuditInput,
  photos: boolean,
): AuditFinding[] {
  const c = input.completeness;
  if (c === null) return [];
  const tab = { kind: "tab", tab: "profile" } as const;
  const countParams = { count: input.photoCount ?? 0 };
  const gaps = c.gaps
    .filter((g) => PHOTO_GAPS.has(g.id) === photos)
    .map((g) =>
      finding(
        g.id,
        g.severity === "important" ? "high" : "medium",
        g.id === "photos_few" ? countParams : {},
        tab,
      ),
    );
  const done = c.done
    .filter((id) => PHOTO_CHECKS.has(id) === photos && !SILENT_CHECKS.has(id))
    .map((id) =>
      finding(`${id}_ok`, "good", id === "photos" ? countParams : {}),
    );
  return [...gaps, ...done];
}

function reviewFindings(r: AuditInput["reviews"]): AuditFinding[] {
  if (r === null) return [];
  if (r.total <= 0 && r.unreplied <= 0) return [finding("no_reviews", "info")];
  const tab = { kind: "tab", tab: "reviews" } as const;
  // Same order as the Reviews tab verdict: unanswered low-star reviews come first.
  const reply =
    r.unrepliedLowStar > 0
      ? finding(
          "unreplied_low",
          "high",
          { count: r.unreplied, low: r.unrepliedLowStar },
          tab,
        )
      : reviewsVerdict(r.unreplied) === "attention"
        ? finding("unreplied", "medium", { count: r.unreplied }, tab)
        : finding("replied_ok", "good", { count: r.total });
  const rating =
    r.rating !== null && r.rating > 0 && r.total > 0
      ? [
          finding("rating", "info", {
            rating: r.rating.toFixed(1),
            count: r.total,
          }),
        ]
      : [];
  return [reply, ...rating];
}

function postFindings(p: AuditInput["posts"]): AuditFinding[] {
  if (p === null) return [];
  const days = p.daysSinceLastPost;
  if (postsVerdict(days) === "good") {
    return [finding("posts_recent_ok", "good", { days: days ?? 0 })];
  }
  const chat = { kind: "chat", prompt: "write_post" } as const;
  return [
    days === null
      ? finding("posts_never", "medium", {}, chat)
      : finding("posts_stale", "medium", { days }, chat),
  ];
}

function listingFindings(l: AuditInput["listings"]): AuditFinding[] {
  if (l === null || l.total <= 0) return [];
  // No threshold exists for other platforms: a fact, not a problem.
  return l.done >= l.total
    ? [finding("listings_ok", "good", { total: l.total })]
    : [
        finding(
          "listings_some",
          "info",
          { done: l.done, total: l.total },
          {
            kind: "tab",
            tab: "listings",
          },
        ),
      ];
}

function viewsFindings(p: AuditInput["performance"]): AuditFinding[] {
  if (p === null || p.views === null) return [];
  const { views, changePct } = p;
  if (changePct === null) return [finding("views", "info", { views })];
  if (performanceVerdict(changePct) === "attention") {
    return [
      finding(
        "views_down",
        "medium",
        { views, percent: Math.abs(changePct) },
        {
          kind: "tab",
          tab: "performance",
        },
      ),
    ];
  }
  const change = `${changePct > 0 ? "+" : ""}${changePct}%`;
  return [finding("views_steady", "good", { views, change })];
}

function searchTermFindings(
  allTerms: AuditInput["searchTerms"],
): AuditFinding[] {
  const terms = (allTerms ?? []).filter((t) => !t.brand);
  if (terms.length === 0) return [];
  const missing = terms.filter((t) => !t.inProfile);
  if (missing.length === 0) {
    return [finding("terms_ok", "good", { count: terms.length })];
  }
  const listed = missing.slice(0, MAX_LISTED_TERMS).map((t) => t.keyword);
  return [
    finding(
      "terms_missing",
      "info",
      {
        missing: missing.length,
        count: terms.length,
        terms: listed.join(" · "),
      },
      { kind: "tab", tab: "profile" },
    ),
  ];
}

const rank = (f: AuditFinding): number => AUDIT_SEVERITIES.indexOf(f.severity);

/** Every finding the venue's facts support, grouped by area, worst first inside each area. */
export function buildAudit(input: AuditInput): AuditReportContent {
  const byArea: Record<AuditAreaId, AuditFinding[]> = {
    profile: completenessFindings(input, false),
    reviews: reviewFindings(input.reviews),
    posts: postFindings(input.posts),
    photos: completenessFindings(input, true),
    listings: listingFindings(input.listings),
    performance: [
      ...viewsFindings(input.performance),
      ...searchTermFindings(input.searchTerms),
    ],
  };
  return {
    completeness: input.completeness?.percentage ?? null,
    areas: AUDIT_AREA_IDS.filter((id) => byArea[id].length > 0).map((id) => ({
      id,
      // Stable sort keeps the completeness model's own weight order inside a severity.
      findings: [...byArea[id]].sort((a, b) => rank(a) - rank(b)),
    })),
  };
}
