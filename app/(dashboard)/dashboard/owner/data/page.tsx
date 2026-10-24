"use client";

import { Loader2 } from "lucide-react";
import { useDataIntegrity } from "./_components/use-data-integrity";
import {
  groupByCategory,
  groupBySeverity,
} from "./_components/integrity-helpers";
import { DataIntegrityHeader } from "./_components/data-integrity-header";
import { DataIntegrityScoreCard } from "./_components/data-integrity-score-card";
import { DatabaseStatsGrid } from "./_components/database-stats-grid";
import { SeveritySummaryGrid } from "./_components/severity-summary-grid";
import { NoIssuesCard } from "./_components/no-issues-card";
import { CriticalIssuesAlert } from "./_components/critical-issues-alert";
import { IssuesTabs } from "./_components/issues-tabs";

export default function DataIntegrityPage(): React.ReactElement {
  const { result, loading, fixing, runCheck, handleFix } = useDataIntegrity();

  if ((loading ?? false) && (result === null || result === undefined)) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">Checking data integrity...</p>
        </div>
      </div>
    );
  }

  const grouped =
    result !== undefined && result !== null
      ? groupByCategory(result.issues)
      : {};
  const bySeverity =
    result !== undefined && result !== null
      ? groupBySeverity(result.issues)
      : {};

  return (
    <div className="space-y-6">
      <DataIntegrityHeader loading={loading} onRefresh={runCheck} />

      <DataIntegrityScoreCard result={result} />

      <DatabaseStatsGrid result={result} />

      <SeveritySummaryGrid bySeverity={bySeverity} />

      {result?.totalIssues === 0 && <NoIssuesCard />}

      {(bySeverity["critical"]?.length ?? 0) > 0 && (
        <CriticalIssuesAlert
          count={
            bySeverity["critical"]?.reduce((sum, i) => sum + i.count, 0) ?? 0
          }
        />
      )}

      {result !== undefined &&
        result !== null &&
        (result.totalIssues ?? 0) > 0 && (
          <IssuesTabs
            result={result}
            grouped={grouped}
            fixing={fixing}
            onFix={handleFix}
          />
        )}
    </div>
  );
}
