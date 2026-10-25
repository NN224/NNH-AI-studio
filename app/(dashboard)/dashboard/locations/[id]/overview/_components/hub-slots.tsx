import type React from "react";
import { getTranslations } from "next-intl/server";
import type { getOverviewPerformance } from "@/app/data/overview";
import {
  explainMetrics,
  type OverviewFacts,
} from "@/lib/overview/explain-metrics";
import {
  performanceVerdict,
  summarizeVerdicts,
  type HubVerdict,
} from "@/lib/overview/hub-verdicts";
import { buildDailySeries } from "@/lib/overview/performance-series";
import type { AuditSignal } from "@/lib/audit/signals";
import { PerformanceCard } from "./performance-card";

type PerformancePromise = ReturnType<typeof getOverviewPerformance>;

// Both slots await the same promise: Google data streams in without holding up the page.
export async function PerformanceSlot({
  performance,
  facts,
  signals,
  locationId,
  href,
}: {
  performance: PerformancePromise;
  facts: OverviewFacts | null;
  signals: AuditSignal[];
  locationId: string;
  href: string;
}): Promise<React.JSX.Element> {
  const data = await performance;
  const comparison = data?.comparison ?? null;
  return (
    <PerformanceCard
      href={href}
      metrics={
        comparison
          ? explainMetrics(comparison, facts, signals, locationId)
          : null
      }
      series={comparison ? buildDailySeries(comparison) : []}
    />
  );
}

export async function SummarySlot({
  performance,
  baseVerdicts,
}: {
  performance: PerformancePromise;
  baseVerdicts: HubVerdict[];
}): Promise<React.JSX.Element> {
  const [data, t] = await Promise.all([
    performance,
    getTranslations("overview_hub"),
  ]);
  const viewsPct = data?.comparison.changes.views.total ?? null;
  const verdicts =
    data === null
      ? baseVerdicts
      : [
          ...baseVerdicts,
          performanceVerdict(viewsPct === null ? null : Math.round(viewsPct)),
        ];
  const { needs, fine } = summarizeVerdicts(verdicts);
  return (
    <p className="text-sm font-medium sm:text-end">
      {t("summary", { needs, fine })}
    </p>
  );
}
