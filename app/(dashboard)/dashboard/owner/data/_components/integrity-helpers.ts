import type { DataIntegrityIssue } from "@/app/actions/owner/owner-health";

export function getHealthColor(score: number): string {
  if (score >= 90) return "text-success";
  if (score >= 70) return "text-warning";
  return "text-danger";
}

/** Fill of a score bar, same thresholds as getHealthColor. */
export function getHealthBar(score: number): string {
  if (score >= 90) return "bg-success-bg";
  if (score >= 70) return "bg-warning-bg";
  return "bg-danger-bg";
}

/** Badge text colour for a result status. */
export function getStatusText(status: string | undefined): string {
  if (status === "ok") return "text-success";
  if (status === "warning") return "text-warning";
  return "text-danger";
}

export function groupByCategory(
  issues: DataIntegrityIssue[],
): Record<string, DataIntegrityIssue[]> {
  return issues.reduce(
    (acc, issue) => {
      if (acc[issue.category] === undefined) acc[issue.category] = [];
      acc[issue.category].push(issue);
      return acc;
    },
    {} as Record<string, DataIntegrityIssue[]>,
  );
}

export function groupBySeverity(
  issues: DataIntegrityIssue[],
): Record<string, DataIntegrityIssue[]> {
  return issues.reduce(
    (acc, issue) => {
      if (acc[issue.severity] === undefined) acc[issue.severity] = [];
      acc[issue.severity].push(issue);
      return acc;
    },
    {} as Record<string, DataIntegrityIssue[]>,
  );
}
