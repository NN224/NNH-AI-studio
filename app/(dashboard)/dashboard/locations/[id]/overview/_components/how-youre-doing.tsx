"use client";

import type React from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import type {
  ExplainedMetric,
  ExplainedMetrics,
  MetricAction,
  MetricActionLabelKey,
  MetricKey,
  MetricReason,
  MetricReasonKey,
} from "@/lib/overview/explain-metrics";
import { formatLocaleNumber } from "@/lib/utils";

const METRIC_ORDER: readonly MetricKey[] = [
  "views",
  "searches",
  "calls",
  "directions",
];

type ReasonsTranslator = ReturnType<typeof useTranslations<"overview_reasons">>;

interface HowYoureDoingProps {
  metrics: ExplainedMetrics | null;
  locationId?: string;
}

function getMetricLabel(t: ReasonsTranslator, key: MetricKey): string {
  switch (key) {
    case "views":
      return t("metric_views");
    case "searches":
      return t("metric_searches");
    case "calls":
      return t("metric_calls");
    case "directions":
      return t("metric_directions");
  }
}

function getReasonText(t: ReasonsTranslator, reason: MetricReason): string {
  const reasonKey: MetricReasonKey = reason.key;
  switch (reasonKey) {
    case "reason_no_post_days":
      return t("reason_no_post_days", { days: reason.values?.days ?? 7 });
    case "reason_no_posts_yet":
      return t("reason_no_posts_yet");
    case "reason_posting_slowed":
      return t("reason_posting_slowed", {
        current: reason.values?.current ?? 0,
        previous: reason.values?.previous ?? 1,
      });
    case "reason_new_low_star":
      return t("reason_new_low_star", { count: reason.values?.count ?? 1 });
    case "reason_unreplied_low_star":
      return t("reason_unreplied_low_star", {
        count: reason.values?.count ?? 1,
      });
    case "reason_hours_missing":
      return t("reason_hours_missing");
    case "reason_phone_missing":
      return t("reason_phone_missing");
  }
}

function getActionLabel(
  t: ReasonsTranslator,
  labelKey: MetricActionLabelKey,
): string {
  switch (labelKey) {
    case "action_post":
      return t("action_post");
    case "action_reply_reviews":
      return t("action_reply_reviews");
    case "action_fix_hours":
      return t("action_fix_hours");
    case "action_add_phone":
      return t("action_add_phone");
  }
}

function resolveActionHref(action: MetricAction, locationId?: string): string {
  if (action.href.startsWith("/dashboard/")) {
    return action.href;
  }
  const trimmedId = (locationId ?? "").trim();
  if (trimmedId !== "" && action.href.startsWith("/")) {
    return `/dashboard/locations/${encodeURIComponent(trimmedId)}${action.href}`;
  }
  return action.href;
}

function ChangeBadge({
  changePct,
}: {
  changePct: number | null;
}): React.JSX.Element | null {
  if (changePct === null) {
    return null;
  }
  if (changePct === 0) {
    return (
      <span
        dir="ltr"
        className="text-xs font-medium tabular-nums text-muted-foreground"
      >
        0%
      </span>
    );
  }
  const up = changePct > 0;
  return (
    <span
      dir="ltr"
      className={`text-xs font-medium tabular-nums ${up ? "text-success" : "text-danger"}`}
    >
      {up ? "+" : "−"}
      {Math.abs(changePct)}%
    </span>
  );
}

function MetricRow({
  metricKey,
  metric,
  locale,
  locationId,
  t,
}: {
  metricKey: MetricKey;
  metric: ExplainedMetric;
  locale: string;
  locationId?: string;
  t: ReasonsTranslator;
}): React.JSX.Element {
  return (
    <li className="space-y-1 py-3 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm">{getMetricLabel(t, metricKey)}</span>
        <span className="flex items-baseline gap-2">
          <span className="text-lg font-semibold tabular-nums">
            {metric.value !== null
              ? formatLocaleNumber(metric.value, locale)
              : "—"}
          </span>
          <ChangeBadge changePct={metric.changePct} />
        </span>
      </div>
      {metric.reason !== undefined && metric.action !== undefined ? (
        <p className="text-xs text-muted-foreground">
          {getReasonText(t, metric.reason)}{" "}
          <Link
            href={resolveActionHref(metric.action, locationId)}
            className="font-medium text-brand underline-offset-2 hover:underline"
          >
            {getActionLabel(t, metric.action.labelKey)}
          </Link>
        </p>
      ) : null}
    </li>
  );
}

export function HowYoureDoing({
  metrics,
  locationId,
}: HowYoureDoingProps): React.JSX.Element | null {
  const t = useTranslations("overview_reasons");
  const locale = useLocale();

  if (metrics === null) {
    return null;
  }

  return (
    <Card size="compact" className="gap-4 p-5">
      <p className="text-xs font-semibold text-muted-foreground">
        {t("title")}
      </p>
      <ul className="divide-y divide-border/60">
        {METRIC_ORDER.map((key) => (
          <MetricRow
            key={key}
            metricKey={key}
            metric={metrics[key]}
            locale={locale}
            locationId={locationId}
            t={t}
          />
        ))}
      </ul>
    </Card>
  );
}
