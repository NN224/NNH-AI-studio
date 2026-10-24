"use client";

import React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations } from "next-intl";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PlanQuotas } from "@/lib/config/subscription-plans";
import { useUserPlan } from "@/hooks/use-user-plan";

type MeteredQuota = keyof Pick<
  PlanQuotas,
  "aiRepliesPerMonth" | "chatMessagesPerMonth" | "postsPerMonth"
>;
const METERED_QUOTAS: readonly MeteredQuota[] = [
  "aiRepliesPerMonth",
  "chatMessagesPerMonth",
  "postsPerMonth",
];

/** Free plan only: this month's usage against each quota, plus the upgrade hint. */
export function BillingFreeQuotas(): React.JSX.Element {
  const t = useTranslations("settings");
  const tPlan = useTranslations("plan");
  const tPricing = useTranslations("pricing_page");
  const tAgent = useTranslations("agent");
  const { usage, quotas } = useUserPlan();

  const quotaLabel = (quota: MeteredQuota): string =>
    quota === "aiRepliesPerMonth"
      ? tPricing("compare_ai_replies")
      : quota === "chatMessagesPerMonth"
        ? tAgent("tab_assistant")
        : tAgent("tab_posts");

  return (
    <div className="mt-6 pt-6 border-t border-ui-12/5 space-y-4">
      <div className="grid gap-2 md:grid-cols-3">
        {METERED_QUOTAS.map((quota) => {
          const limit = quotas[quota];
          return (
            <Card size="compact" key={quota} className="p-3">
              <p className="text-sm text-ui-8">{quotaLabel(quota)}</p>
              <p className="text-xs text-ui-6 mt-0.5 tabular-nums">
                {Number.isFinite(limit)
                  ? tPlan("usage_meter", { used: usage[quota], limit })
                  : tPlan("usage_unlimited")}
              </p>
            </Card>
          );
        })}
      </div>
      <Card size="compact" className="flex-row items-start gap-3">
        <Sparkles className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h4 className="text-sm font-medium text-ui-12 mb-1">
            {t("billing_unlock_title")}
          </h4>
          <p className="text-xs text-ui-7">{tPlan("upgrade_required_desc")}</p>
          <Button asChild variant="ghost" size="auto" className="mt-2">
            <Link href="/pricing">
              {tPlan("upgrade_cta")}
              <ArrowRight className="size-3 rtl:rotate-180" />
            </Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
