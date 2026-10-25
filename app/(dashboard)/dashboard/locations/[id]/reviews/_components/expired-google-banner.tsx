"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

interface ExpiredGoogleBannerProps {
  isGoogleExpired: boolean;
}

export function ExpiredGoogleBanner({
  isGoogleExpired,
}: ExpiredGoogleBannerProps): React.JSX.Element | null {
  const t = useTranslations("reviews_page");

  if (!isGoogleExpired) return null;

  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-warning-border/40 bg-warning-bg/10 text-warning"
    >
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-warning-bg/20 text-warning shrink-0">
          <AlertTriangle className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-medium text-warning">
            {t("google_expired_title")}
          </p>
          <p className="text-xs text-warning/80">{t("google_expired_desc")}</p>
        </div>
      </div>
      <Button
        asChild
        size="sm"
        variant="outline"
        className="border-warning-border/50 bg-warning-bg/20 text-warning hover:bg-warning-bg/30 hover:text-ui-12 text-xs shrink-0 ms-auto sm:ms-0"
      >
        <Link
          href="/dashboard/settings?tab=connected"
          className="inline-flex items-center gap-1.5"
        >
          <span>{t("google_reconnect_link")}</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </Link>
      </Button>
    </div>
  );
}
