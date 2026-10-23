import type { IntegrationStatus } from "@/app/actions/owner/owner-health";

export function getHealthColor(score: number): string {
  if (score >= 90) return "text-green-500";
  if (score >= 70) return "text-yellow-500";
  return "text-red-500";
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
