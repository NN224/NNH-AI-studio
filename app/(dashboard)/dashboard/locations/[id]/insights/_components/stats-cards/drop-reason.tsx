"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ExplainedMetric } from "@/lib/overview/explain-metrics";
import {
  getActionLabel,
  getReasonText,
} from "../../../overview/_components/metric-reasons";

/** The likely reason under a stat card that dropped, with the button that fixes it. */
export function DropReason({
  metric,
}: {
  metric: ExplainedMetric | undefined;
}): React.JSX.Element | null {
  const t = useTranslations("overview_reasons");
  if (metric?.reason === undefined || metric.action === undefined) return null;
  return (
    <p className="mt-2 text-xs text-muted-foreground">
      {getReasonText(t, metric.reason)}{" "}
      <Link
        href={metric.action.href}
        className="font-medium text-brand underline-offset-2 hover:underline"
      >
        {getActionLabel(t, metric.action.labelKey)}
      </Link>
    </p>
  );
}
