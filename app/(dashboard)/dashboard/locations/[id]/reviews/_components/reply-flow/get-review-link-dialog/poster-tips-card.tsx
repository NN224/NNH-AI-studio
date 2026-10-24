"use client";

import type { JSX } from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";

export function PosterTipsCard(): JSX.Element {
  const t = useTranslations("reviewLink");

  return (
    <Card size="compact">
      <p className="text-foreground text-sm font-semibold mb-2">
        {t("pro_tips")}
      </p>
      <ul className="text-ui-7 text-xs space-y-1.5">
        <li>• {t("tip_print_size")}</li>
        <li>• {t("tip_checkout")}</li>
        <li>• {t("tip_laminate")}</li>
        <li>• {t("tip_receipts")}</li>
      </ul>
    </Card>
  );
}
