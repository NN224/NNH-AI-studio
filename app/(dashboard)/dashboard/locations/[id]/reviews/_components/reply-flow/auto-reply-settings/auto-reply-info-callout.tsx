"use client";

import type { JSX } from "react";
import { Info } from "lucide-react";
import { useTranslations } from "next-intl";

export function AutoReplyInfoCallout(): JSX.Element {
  const t = useTranslations("auto_reply_settings");

  return (
    <div className="flex items-start gap-1.5 p-2 rounded-lg bg-blue-500/5 border border-blue-500/20">
      <Info className="w-3.5 h-3.5 text-blue-400 mt-0.5 flex-shrink-0" />
      <p className="text-2xs leading-tight text-blue-300/80">
        {t("how_it_works")}
      </p>
    </div>
  );
}
