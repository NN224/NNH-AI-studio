"use client";

import type { JSX } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";

export function AutoReplyUpgradeBanner(): JSX.Element {
  const t = useTranslations("auto_reply_settings");
  const tPlan = useTranslations("plan");

  return (
    <div className="mx-3 mb-2.5 p-2.5 rounded-lg bg-warning-bg/10 border border-warning-border/20 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-warning">
            {tPlan("upgrade_required_title")}
          </p>
          <p className="text-ui-7 text-caption mt-0.5">
            {tPlan("upgrade_required_desc")}{" "}
            {t.has("free_plan_drafts_note")
              ? t("free_plan_drafts_note")
              : "Free accounts still receive AI reply drafts for approval."}
          </p>
        </div>
        <Button
          asChild
          size="sm"
          variant="outline"
          className="text-xs h-7 border-warning-border/30 text-warning hover:bg-warning-bg/20 shrink-0 self-start sm:self-auto"
        >
          <Link href="/pricing">{tPlan("upgrade_cta")}</Link>
        </Button>
      </div>
    </div>
  );
}
