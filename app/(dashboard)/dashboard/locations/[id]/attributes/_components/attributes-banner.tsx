"use client";

import Link from "next/link";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAttrTranslations } from "./use-attr-translations";

export function AttributesExpiredBanner(): React.JSX.Element {
  const t = useAttrTranslations();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-warning-border/30 bg-warning-bg/10 text-warning">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-warning-bg/20 text-warning shrink-0 mt-0.5 sm:mt-0">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-ui-12">
            {t("google_expired_title")}
          </h4>
          <p className="text-xs text-warning/80 mt-0.5">
            {t("google_expired_desc")}
          </p>
        </div>
      </div>

      <div className="shrink-0 flex items-center justify-end">
        <Button
          size="sm"
          variant="outline"
          asChild
          className="border-warning-border/40 text-warning hover:bg-warning-bg/20 hover:text-ui-12 gap-2 w-full sm:w-auto"
        >
          <Link href="/dashboard/settings?tab=connected">
            <span>{t("reconnect_account")}</span>
            <ExternalLink className="h-3.5 w-3.5 rtl:rotate-180" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
