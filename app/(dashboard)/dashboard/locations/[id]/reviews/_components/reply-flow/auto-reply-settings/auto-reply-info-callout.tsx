"use client";

import type { JSX } from "react";
import { Info } from "lucide-react";
import { useTranslations } from "next-intl";

export function AutoReplyInfoCallout(): JSX.Element {
  const t = useTranslations("auto_reply_settings");

  return (
    <div className="flex items-start gap-1.5 p-2 rounded-lg bg-info-bg/5 border border-info-border/20">
      <Info className="w-3.5 h-3.5 text-info mt-0.5 flex-shrink-0" />
      <p className="text-2xs leading-tight text-info/80">{t("how_it_works")}</p>
    </div>
  );
}
