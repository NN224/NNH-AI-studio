"use client";

import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";

// ============================================================================
// Free Plan Card (None mode)
// ============================================================================

export function FreePlanCard(): React.JSX.Element {
  const t = useTranslations("daily_brief");

  return (
    <div className="border border-purple-500/20 bg-ui-1/40 backdrop-blur-xl rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 ring-1 ring-purple-500/20">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-ui-12">
            {t("free_tier_title")}
          </h3>
          <p className="text-xs text-ui-7">{t("free_tier_desc")}</p>
        </div>
      </div>
      <Button
        asChild
        size="sm"
        className="bg-purple-600 hover:bg-purple-700 text-ui-12 shrink-0"
      >
        <Link href="/pricing" className="flex items-center gap-1.5">
          {t("free_tier_cta")}
          <ArrowRight className="size-3.5" />
        </Link>
      </Button>
    </div>
  );
}
