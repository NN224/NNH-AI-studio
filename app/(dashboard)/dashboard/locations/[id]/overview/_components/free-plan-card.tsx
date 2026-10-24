"use client";

import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";

// ============================================================================
// Free Plan Card (None mode)
// ============================================================================

export function FreePlanCard(): React.JSX.Element {
  const t = useTranslations("daily_brief");

  return (
    <Card
      size="compact"
      className="flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ui-3 text-ui-9">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-ui-12">
            {t("free_tier_title")}
          </h3>
          <p className="text-xs text-ui-7">{t("free_tier_desc")}</p>
        </div>
      </div>
      <Button asChild size="sm" variant="outline" className="shrink-0">
        <Link href="/pricing">
          {t("free_tier_cta")}
          <ArrowRight className="size-3.5 rtl:rotate-180" />
        </Link>
      </Button>
    </Card>
  );
}
