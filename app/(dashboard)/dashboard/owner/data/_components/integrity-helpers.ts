import type { DataIntegrityIssue } from "@/app/actions/owner/owner-health";

export function getHealthColor(score: number): string {
  if (score >= 90) return "text-success";
  if (score >= 70) return "text-warning";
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
