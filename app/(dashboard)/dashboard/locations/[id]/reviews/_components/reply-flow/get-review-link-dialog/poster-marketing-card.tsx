"use client";

import type { JSX } from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";

export function PosterMarketingCard(): JSX.Element {
  const t = useTranslations("reviewLink");

  return (
    <Card size="compact">
      <p className="text-ui-8 text-sm font-semibold mb-1">
        {t("marketing_bonus")}
      </p>
      <p className="text-ui-6 text-xs">{t("marketing_bonus_desc")}</p>
    </Card>
  );
}
