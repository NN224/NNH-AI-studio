import type { IntegrationStatus } from "@/app/actions/owner/owner-health";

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

/** Badge text colour for an integration status. */
export function getStatusText(status: string): string {
  if (status === "online") return "text-success";
  if (status === "degraded") return "text-warning";
  return "text-danger";
}

export function groupByCategory(
  integrations: IntegrationStatus[],
): Record<string, IntegrationStatus[]> {
  return integrations.reduce(
    (acc, item) => {
      if (acc[item.category] === null || acc[item.category] === undefined)
        acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    },
    {} as Record<string, IntegrationStatus[]>,
  );
}
