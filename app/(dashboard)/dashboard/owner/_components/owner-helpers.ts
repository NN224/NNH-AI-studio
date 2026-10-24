import type { DashboardStats } from "./use-owner-stats";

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

export function getHealthBadge(score: number): {
  className: string;
  textKey: string;
} {
  if (score >= 90) return { className: "text-success", textKey: "healthy" };
  if (score >= 70) return { className: "text-warning", textKey: "warning" };
  return { className: "text-danger", textKey: "critical" };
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
