// lib/assistant/reports/audit-text.ts
// Words for a saved audit, from the assistant_reports messages of the reader's language.
// The body and the plain-text copy both use these, so they always say the same thing.
import {
  AUDIT_SEVERITIES,
  type AuditAction,
  type AuditFinding,
  type AuditReportContent,
  type AuditSeverity,
} from "./types";

/** The assistant_reports translator (next-intl's `t`, typed as much as this file needs). */
export interface AuditTranslate {
  (key: string, values?: Record<string, string | number>): string;
  has: (key: string) => boolean;
}

/** The sentence of a finding, or null for an id this version has no words for. */
export function auditFindingText(
  finding: AuditFinding,
  t: AuditTranslate,
): string | null {
  const key = `audit_findings.${finding.id}`;
  return t.has(key) ? t(key, finding.params) : null;
}

export function auditActionLabel(
  action: AuditAction,
  t: AuditTranslate,
): string {
  return action.kind === "tab"
    ? t(`audit_action_${action.tab}`)
    : t(`audit_action_${action.prompt}`);
}

function auditCounts(
  content: AuditReportContent,
): Record<AuditSeverity, number> {
  const all = content.areas.flatMap((a) => a.findings);
  return Object.fromEntries(
    AUDIT_SEVERITIES.map((s) => [
      s,
      all.filter((f) => f.severity === s).length,
    ]),
  ) as Record<AuditSeverity, number>;
}

/** The headline parts: completeness first, then each severity that has findings. */
function auditHeadline(
  content: AuditReportContent,
  t: AuditTranslate,
): Array<{ severity: AuditSeverity | null; text: string }> {
  const counts = auditCounts(content);
  const completeness =
    content.completeness === null
      ? []
      : [
          {
            severity: null,
            text: t("audit_completeness", { percent: content.completeness }),
          },
        ];
  const severities = AUDIT_SEVERITIES.filter((s) => counts[s] > 0).map((s) => ({
    severity: s,
    text: t(`audit_count_${s}`, { count: counts[s] }),
  }));
  return [...completeness, ...severities];
}

/** The whole audit as plain text, for the viewer's Copy button. */
export function auditPlainText(
  title: string,
  content: AuditReportContent,
  t: AuditTranslate,
): string {
  const headline = auditHeadline(content, t)
    .map((h) => h.text)
    .join(" · ");
  const areas = content.areas.map((area) => {
    const rows = area.findings.flatMap((f) => {
      const text = auditFindingText(f, t);
      return text === null
        ? []
        : [`- ${t(`audit_severity_${f.severity}`)}: ${text}`];
    });
    return [t(`audit_area_${area.id}`), ...rows].join("\n");
  });
  return [title, headline, ...areas].filter((part) => part !== "").join("\n\n");
}
