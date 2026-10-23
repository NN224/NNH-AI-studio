import type { DashboardStats } from "./use-owner-stats";

export function getHealthColor(score: number): string {
  if (score >= 90) return "text-green-500";
  if (score >= 70) return "text-yellow-500";
  return "text-red-500";
}

export function getHealthBadge(
  score: number,
): {
  variant: "default" | "secondary" | "destructive";
  textKey: string;
} {
  if (score >= 90) return { variant: "default" as const, textKey: "healthy" };
  if (score >= 70)
    return { variant: "secondary" as const, textKey: "warning" };
  return { variant: "destructive" as const, textKey: "critical" };
}

export function getOverallHealth(stats: DashboardStats): number {
  const scores: number[] = [];
  if (stats.integrations !== null && stats.integrations !== undefined)
    scores.push(stats.integrations.score);
  if (stats.dataIntegrity !== null && stats.dataIntegrity !== undefined)
    scores.push(stats.dataIntegrity.score);
  if (stats.systemHealth?.dbConnected === true) scores.push(100);

  if (scores.length === 0) return 0;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}
