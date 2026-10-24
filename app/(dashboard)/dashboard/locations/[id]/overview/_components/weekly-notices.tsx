"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";

// Upgrade notices of the weekly (free) brief. Neutral: the page's one orange is the
// priority action, so every upgrade link is an outline button.

function UpgradeButton({ label }: { label: string }): React.JSX.Element {
  return (
    <Button asChild size="sm" variant="outline">
      <Link href="/pricing">
        {label}
        <ArrowRight className="size-3.5 rtl:rotate-180" />
      </Link>
    </Button>
  );
}

export function WeeklyWhatYouGet(): React.JSX.Element {
  const t = useTranslations("daily_brief");
  return (
    <Card size="compact" className="gap-3">
      <p className="text-sm font-medium text-ui-9">
        {t("weekly_brief_what_you_get")}
      </p>
      <div>
        <UpgradeButton label={t("upgrade_for_daily")} />
      </div>
    </Card>
  );
}

export function RepliesExhaustedNotice({
  quota,
}: {
  quota: number;
}): React.JSX.Element {
  const t = useTranslations("daily_brief");
  return (
    <Card size="compact" className="gap-3">
      <p className="text-sm text-ui-8">
        {t("monthly_replies_used", { quota })}
      </p>
      <div>
        <UpgradeButton label={t("upgrade_for_unlimited")} />
      </div>
    </Card>
  );
}

export function MoreReviewsWaiting({
  count,
}: {
  count: number;
}): React.JSX.Element {
  const t = useTranslations("daily_brief");
  return (
    <Card
      size="compact"
      className="flex-row flex-wrap items-center justify-between gap-2 p-3.5 text-xs text-ui-8"
    >
      <span className="leading-relaxed">
        {t("more_reviews_waiting", { count })}
      </span>
      <Link
        href="/pricing"
        className="inline-flex shrink-0 items-center gap-1 font-semibold text-foreground underline underline-offset-4"
      >
        {t("upgrade_inline")}
        <ArrowRight className="size-3 rtl:rotate-180" />
      </Link>
    </Card>
  );
}
