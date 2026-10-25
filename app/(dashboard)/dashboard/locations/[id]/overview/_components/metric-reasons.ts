import type { useTranslations } from "next-intl";
import type {
  MetricActionLabelKey,
  MetricKey,
  MetricReason,
} from "@/lib/overview/explain-metrics";

type ReasonsTranslator = ReturnType<typeof useTranslations<"overview_reasons">>;

export function getMetricLabel(t: ReasonsTranslator, key: MetricKey): string {
  return t(`metric_${key}`);
}

export function getReasonText(
  t: ReasonsTranslator,
  reason: MetricReason,
): string {
  switch (reason.key) {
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

export function getActionLabel(
  t: ReasonsTranslator,
  labelKey: MetricActionLabelKey,
): string {
  return t(labelKey);
}
