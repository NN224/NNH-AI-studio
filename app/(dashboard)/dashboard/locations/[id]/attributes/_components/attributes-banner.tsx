"use client";

import Link from "next/link";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAttrTranslations } from "./use-attr-translations";

export function AttributesExpiredBanner(): React.JSX.Element {
  const t = useAttrTranslations();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 shrink-0 mt-0.5 sm:mt-0">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white">
            {t("google_expired_title")}
          </h4>
          <p className="text-xs text-amber-200/80 mt-0.5">
            {t("google_expired_desc")}
          </p>
        </div>
      </div>

      <div className="shrink-0 flex items-center justify-end">
        <Button
          size="sm"
          variant="outline"
          asChild
          className="border-amber-500/40 text-amber-200 hover:bg-amber-500/20 hover:text-white gap-2 w-full sm:w-auto"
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
