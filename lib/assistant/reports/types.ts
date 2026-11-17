// lib/assistant/reports/types.ts
// Saved reports of the AI Assistant tab. Each kind has its own content shape; content read back
// from assistant_reports.content is validated here before the UI sees it.
import { z } from "zod";

export const REPORT_KINDS = [
  "schema",
  "audit",
  "review_analysis",
  "posting_plan",
] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

/** Recommended LocalBusiness properties the profile could not fill, in display order. */
export const SCHEMA_MISSING_KEYS = [
  "address",
  "phone",
  "website",
  "hours",
  "geo",
  "description",
  "image",
] as const;
export type SchemaMissingKey = (typeof SCHEMA_MISSING_KEYS)[number];

const schemaContent = z.object({
  jsonLd: z.record(z.string(), z.unknown()),
  missing: z.array(z.enum(SCHEMA_MISSING_KEYS)),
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

// One member per kind that is built; review_analysis and posting_plan join later.
const reportBody = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("schema"), content: schemaContent }),
  z.object({ kind: z.literal("audit"), content: auditContent }),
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
