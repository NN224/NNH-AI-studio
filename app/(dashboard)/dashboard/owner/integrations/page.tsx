"use client";

import { Loader2 } from "lucide-react";
import { useIntegrationsCheck } from "./_components/use-integrations-check";
import { groupByCategory } from "./_components/integration-helpers";
import { IntegrationsHeader } from "./_components/integrations-header";
import { IntegrationsScoreCard } from "./_components/integrations-score-card";
import { IntegrationsStatsGrid } from "./_components/integrations-stats-grid";
import { IntegrationsCategoryTabs } from "./_components/integrations-category-tabs";

export default function IntegrationsPage(): React.ReactElement {
  const { result, loading, lastChecked, runCheck } = useIntegrationsCheck();

  if (loading && (result === null || result === undefined)) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">Checking integrations...</p>
        </div>
      </div>
    );
  }

  const grouped =
    result !== null && result !== undefined
      ? groupByCategory(result.integrations)
      : {};

  return (
    <div className="space-y-6">
      <IntegrationsHeader
        lastChecked={lastChecked}
        loading={loading}
        onRefresh={runCheck}
      />

      <IntegrationsScoreCard score={result?.score} />

      <IntegrationsStatsGrid summary={result?.summary} />

      <IntegrationsCategoryTabs grouped={grouped} />
    </div>
  );
}
