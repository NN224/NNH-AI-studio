"use client";

import Link from "next/link";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAttrTranslations } from "./use-attr-translations";

export function AttributesExpiredBanner(): React.JSX.Element {
  const t = useAttrTranslations();

  return (
    <Card
      size="compact"
      className="flex-col justify-between gap-4 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <div>
          <h4 className="text-sm font-semibold text-foreground">
            {t("google_expired_title")}
          </h4>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("google_expired_desc")}
          </p>
        </div>
      </div>

      <Button size="sm" variant="outline" asChild className="w-full sm:w-auto">
        <Link href="/dashboard/settings?tab=connected">
          <span>{t("reconnect_account")}</span>
          <ExternalLink className="h-3.5 w-3.5 rtl:-scale-x-100" />
        </Link>
      </Button>
    </Card>
  );
}
