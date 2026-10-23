"use client";

import type { JSX } from "react";
import { useTranslations } from "next-intl";

export function PosterMarketingCard(): JSX.Element {
  const t = useTranslations("reviewLink");

  return (
    <div className="bg-ui-3/50 border border-ui-4/50 rounded-xl p-4">
      <p className="text-ui-8 text-sm font-semibold mb-1">
        {t("marketing_bonus")}
      </p>
      <p className="text-ui-6 text-xs">{t("marketing_bonus_desc")}</p>
    </div>
  );
}
