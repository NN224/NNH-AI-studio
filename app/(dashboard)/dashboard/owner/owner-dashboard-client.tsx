"use client";

import type { DashboardStats } from "./_components/use-owner-stats";
import { useOwnerStats } from "./_components/use-owner-stats";
import { getOverallHealth } from "./_components/owner-helpers";
import { OwnerDashboardHeader } from "./_components/owner-dashboard-header";
import { OverallHealthCard } from "./_components/overall-health-card";
import { OwnerQuickStatsGrid } from "./_components/owner-quick-stats-grid";
import { QuickActionsCard } from "./_components/quick-actions-card";
import { ExternalLinksCard } from "./_components/external-links-card";
import { DataIssuesSummary } from "./_components/data-issues-summary";
import { DatabaseStatsSummary } from "./_components/database-stats-summary";

interface OwnerDashboardClientProps {
  initialStats: DashboardStats;
}

export function OwnerDashboardClient({
  initialStats,
}: OwnerDashboardClientProps): React.ReactElement {
  const { stats, isPending, fetchAllStats } = useOwnerStats(initialStats);
  const overallHealth = getOverallHealth(stats);

  return (
    <div className="space-y-6">
      <OwnerDashboardHeader isPending={isPending} onRefresh={fetchAllStats} />

      <OverallHealthCard score={overallHealth} />

      <OwnerQuickStatsGrid stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <QuickActionsCard />
        <ExternalLinksCard />
      </div>

      {(stats.dataIntegrity?.totalIssues ?? 0) > 0 && (
        <DataIssuesSummary totalIssues={stats.dataIntegrity?.totalIssues ?? 0} />
      )}

      <DatabaseStatsSummary stats={stats} />
    </div>
  );
}
