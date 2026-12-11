// lib/assistant/reports/types.ts
// Saved reports of the AI Assistant tab. Each kind has its own content shape; content read back
// from assistant_reports.content is validated here before the UI sees it.
import { z } from "zod";
import { SCHEMA_ISSUE_KEYS, SCHEMA_SOURCE_FIELDS } from "./schema-checks";
import { eventSchemaContent } from "./event-types";

export const REPORT_KINDS = [
  "schema",
  "audit",
  "review_analysis",
  "posting_plan",
  "search_terms",
  "categories",
  "monthly_report",
  "action_plan",
  "event_schema",
] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

/** Legacy: what old saved schema reports listed as missing, in display order. */
const SCHEMA_MISSING_KEYS = [
  "address",
  "phone",
  "website",
  "hours",
  "geo",
  "description",
  "image",
] as const;

// Reports saved before 2026-12-12 carry only jsonLd and missing; the defaults keep them readable.
const schemaContent = z.object({
  jsonLd: z.record(z.string(), z.unknown()),
  missing: z.array(z.enum(SCHEMA_MISSING_KEYS)).default([]),
  issues: z
    .array(
      z.object({
        level: z.enum(["error", "warning", "info"]),
        key: z.enum(SCHEMA_ISSUE_KEYS),
      }),
    )
    .default([]),
  used: z.array(z.enum(SCHEMA_SOURCE_FIELDS)).default([]),
  addressHidden: z.boolean().default(false),
  sourceSyncedAt: z.string().nullable().default(null),
});
export type SchemaReportContent = z.infer<typeof schemaContent>;

export const AUDIT_SEVERITIES = ["high", "medium", "info", "good"] as const;
export type AuditSeverity = (typeof AUDIT_SEVERITIES)[number];

/** Report sections, in display order. */
export const AUDIT_AREA_IDS = [
  "profile",
  "reviews",
  "posts",
  "photos",
  "listings",
  "performance",
] as const;
export type AuditAreaId = (typeof AUDIT_AREA_IDS)[number];

const AUDIT_TABS = [
  "profile",
  "reviews",
  "posts",
  "listings",
  "performance",
  // The Assistant tab itself, where the reports are made (the action plan's monthly report).
  "assistant",
] as const;
/** Chat prompts an audit row may open; each maps to an existing prompt message. */
export const AUDIT_PROMPTS = ["write_post"] as const;
export type AuditPrompt = (typeof AUDIT_PROMPTS)[number];

const auditAction = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("tab"), tab: z.enum(AUDIT_TABS) }),
  z.object({ kind: z.literal("chat"), prompt: z.enum(AUDIT_PROMPTS) }),
]);
export type AuditAction = z.infer<typeof auditAction>;

// Ids and params only: the text is rendered from messages in the reader's language.
const auditFinding = z.object({
  id: z.string().min(1),
  severity: z.enum(AUDIT_SEVERITIES),
  params: z.record(z.string(), z.union([z.string(), z.number()])),
  action: auditAction.optional(),
});
export type AuditFinding = z.infer<typeof auditFinding>;

const auditContent = z.object({
  completeness: z.number().nullable(),
  areas: z.array(
    z.object({ id: z.enum(AUDIT_AREA_IDS), findings: z.array(auditFinding) }),
  ),
});
export type AuditReportContent = z.infer<typeof auditContent>;

const count = z.number().int().min(0);

// A quote is verbatim review text; it carries no reviewer name, only the stars and the month.
const reviewQuote = z.object({
  text: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  month: z.string().regex(/^\d{4}-\d{2}$/),
});
export type ReviewQuote = z.infer<typeof reviewQuote>;

const reviewTheme = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  summary: z.string(),
  /** Reviews verified by code to support the theme. */
  count,
  quotes: z.array(reviewQuote),
});
export type ReviewTheme = z.infer<typeof reviewTheme>;

// Every number here is counted by code; the model only writes titles, summaries and suggestions.
const reviewAnalysisStats = z.object({
  read: count,
  total: count,
  withText: count,
  replied: count,
  /** ISO dates of the oldest and newest review read. */
  from: z.string().nullable(),
  to: z.string().nullable(),
  /** The rating as stored on the location. */
  rating: z.number().nullable(),
  ratingCounts: z.object({
    "1": count,
    "2": count,
    "3": count,
    "4": count,
    "5": count,
  }),
});
export type ReviewAnalysisStats = z.infer<typeof reviewAnalysisStats>;

const reviewAnalysisContent = z.object({
  stats: reviewAnalysisStats,
  complaints: z.array(reviewTheme),
  praise: z.array(reviewTheme),
  /** Each suggestion names the id of a theme in this report. */
  suggestions: z.array(
    z.object({ text: z.string().min(1), theme: z.string().min(1) }),
  ),
});
export type ReviewAnalysisContent = z.infer<typeof reviewAnalysisContent>;

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

// Dates come from code; the model writes topic, text and photo idea, all checked by code.
const postingPlanItem = z.object({
  date: isoDay,
  topic: z.string().min(1),
  text: z.string().min(1),
  /** What kind of the venue's own photo fits; may be empty. */
  photo: z.string(),
});
export type PostingPlanItem = z.infer<typeof postingPlanItem>;

const postingPlanContent = z.object({
  /** The first day of week 1 (the day after the plan was made, in Dubai time). */
  start: isoDay,
  items: z.array(postingPlanItem),
});
export type PostingPlanContent = z.infer<typeof postingPlanContent>;

const isoMonth = z.string().regex(/^\d{4}-\d{2}$/);

/** The Performance tab's tags for a search term (lib/insights/keyword-relevance.ts RelevanceTag). */
export const SEARCH_TERM_GROUPS = [
  "relevant",
  "location",
  "irrelevant",
  "competitor",
  "brand",
] as const;
export type SearchTermGroup = (typeof SEARCH_TERM_GROUPS)[number];
export const SEARCH_TERM_MOVES = ["new", "up", "down", "same"] as const;
export type SearchTermMove = (typeof SEARCH_TERM_MOVES)[number];

// Terms are stored as Google returns them; numbers are Google's own.
const searchTermRow = z.object({
  term: z.string().min(1),
  /** The count, or Google's threshold when below is true ("fewer than value"). */
  value: count,
  below: z.boolean(),
  inProfile: z.boolean(),
  group: z.enum(SEARCH_TERM_GROUPS).nullable(),
  /** Against the month before; null when either month has no real count. */
  move: z.enum(SEARCH_TERM_MOVES).nullable(),
});
export type SearchTermRow = z.infer<typeof searchTermRow>;

const searchTermsContent = z.object({
  month: isoMonth,
  /** The month the movements compare with; null when Google had no data for it. */
  compared: isoMonth.nullable(),
  terms: z.array(searchTermRow),
  newTerms: z.array(z.string().min(1)),
  /** Listed terms not written in the profile that the tab would suggest adding. */
  toUse: z.array(z.string().min(1)),
});
export type SearchTermsReportContent = z.infer<typeof searchTermsContent>;

const CATEGORY_REASON_KINDS = ["search", "attribute", "related"] as const;

// Category names as Google returns them; the reason is the Profile tab's own.
const categoriesContent = z.object({
  primary: z.string().nullable(),
  additional: z.array(z.string().min(1)),
  /** Google's limit of additional categories. */
  limit: count,
  /** null when the suggestions could not be loaded. */
  suggestions: z
    .array(
      z.object({
        name: z.string().min(1),
        reason: z.object({
          kind: z.enum(CATEGORY_REASON_KINDS),
          detail: z.string(),
        }),
      }),
    )
    .nullable(),
});
export type CategoryCheckContent = z.infer<typeof categoriesContent>;

/** Rows of the monthly report, in display order within their section. */
export const MONTHLY_ROW_IDS = [
  "views",
  "views_search",
  "views_maps",
  "calls",
  "directions",
  "website",
  "bookings",
  "reviews_new",
  "reviews_rating",
  "reviews_replied",
  "reviews_low",
  "posts",
] as const;
export type MonthlyRowId = (typeof MONTHLY_ROW_IDS)[number];

// Every number is counted by code. changePct is null when there is nothing fair to compare.
const monthlyRow = z.object({
  id: z.enum(MONTHLY_ROW_IDS),
  current: z.number().min(0),
  previous: z.number().min(0).nullable(),
  changePct: z.number().nullable(),
});
export type MonthlyRow = z.infer<typeof monthlyRow>;

/** Why a monthly report has no written part. */
const MONTHLY_WRITTEN_MISSING = ["no_credit", "unavailable"] as const;

const monthlyReportContent = z.object({
  venue: z.string(),
  month: isoMonth,
  previousMonth: isoMonth,
  /** null when the section could not be loaded. */
  performance: z
    .object({
      rows: z.array(monthlyRow),
      /** false when Google had not published every day of both months. */
      complete: z.boolean(),
    })
    .nullable(),
  reviews: z
    .object({
      rows: z.array(monthlyRow),
      /** Standing totals as stored on the location. */
      rating: z.number().nullable(),
      total: count,
    })
    .nullable(),
  posts: monthlyRow.nullable(),
  searchTerms: z
    .array(
      z.object({ term: z.string().min(1), value: count, below: z.boolean() }),
    )
    .nullable(),
  /** Written by a model in the creation locale, numbers checked by code. */
  written: z
    .object({
      summary: z.string().min(1),
      highlights: z.array(z.string().min(1)),
      nextSteps: z.array(z.string().min(1)),
    })
    .nullable(),
  writtenMissing: z.enum(MONTHLY_WRITTEN_MISSING).nullable(),
});
export type MonthlyReportContent = z.infer<typeof monthlyReportContent>;

/** Habits every plan may carry, each with its own sentence and tab (action_plan_routine.*). */
export const ACTION_PLAN_ROUTINES = [
  "weekly_post",
  "reply_reviews",
  "monthly_report",
  "search_terms",
  "photos",
] as const;
export type ActionPlanRoutine = (typeof ACTION_PLAN_ROUTINES)[number];

// What an action answers. Audit findings keep ids and params so "Why" renders in the reader's
// language; theme titles are kept as the review analysis wrote them.
const actionPlanWhy = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("audit"), finding: auditFinding }),
  z.object({ kind: z.literal("complaint"), title: z.string().min(1), count }),
  z.object({ kind: z.literal("praise"), title: z.string().min(1), count }),
  z.object({
    kind: z.literal("routine"),
    routine: z.enum(ACTION_PLAN_ROUTINES),
  }),
]);
export type ActionPlanWhy = z.infer<typeof actionPlanWhy>;

// Title and detail are written in the creation locale; source, why and action come from code.
const actionPlanItem = z.object({
  month: z.number().int().min(1).max(3),
  title: z.string().min(1),
  detail: z.string(),
  /** The source ref the action cites (A1, C1, P1, R1). */
  source: z.string().min(1),
  why: actionPlanWhy,
  action: auditAction,
  /** Added by code: a "fix first" finding the model left out. */
  added: z.boolean(),
});
export type ActionPlanItem = z.infer<typeof actionPlanItem>;

const actionPlanContent = z.object({
  /** The first day of month 1 (the day after the plan was made, in Dubai time). */
  start: isoDay,
  items: z.array(actionPlanItem),
  /** What the plan could draw on besides routines. */
  inputs: z.object({
    findings: count,
    themes: count,
    /** False when no saved review analysis of this venue existed. */
    reviewAnalysis: z.boolean(),
  }),
});
export type ActionPlanContent = z.infer<typeof actionPlanContent>;

// One member per kind that is built.
const reportBody = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("schema"), content: schemaContent }),
  z.object({ kind: z.literal("audit"), content: auditContent }),
  z.object({
    kind: z.literal("review_analysis"),
    content: reviewAnalysisContent,
  }),
  z.object({ kind: z.literal("posting_plan"), content: postingPlanContent }),
  z.object({ kind: z.literal("search_terms"), content: searchTermsContent }),
  z.object({ kind: z.literal("categories"), content: categoriesContent }),
  z.object({
    kind: z.literal("monthly_report"),
    content: monthlyReportContent,
  }),
  z.object({ kind: z.literal("action_plan"), content: actionPlanContent }),
  z.object({ kind: z.literal("event_schema"), content: eventSchemaContent }),
]);
export type ReportBody = z.infer<typeof reportBody>;

/** The typed body of a stored report, or null when kind and content do not match. */
export function parseReportBody(
  kind: string,
  content: unknown,
): ReportBody | null {
  const parsed = reportBody.safeParse({ kind, content });
  return parsed.success ? parsed.data : null;
}

export function isReportKind(value: string): value is ReportKind {
  return (REPORT_KINDS as readonly string[]).includes(value);
}
