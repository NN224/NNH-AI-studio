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

// One member per kind that is built; audit, review_analysis and posting_plan join later.
const reportBody = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("schema"), content: schemaContent }),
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
