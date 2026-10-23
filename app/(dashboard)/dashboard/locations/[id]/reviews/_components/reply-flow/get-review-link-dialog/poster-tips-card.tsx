"use client";

import type { JSX } from "react";
import { useTranslations } from "next-intl";

export function PosterTipsCard(): JSX.Element {
  const t = useTranslations("reviewLink");

  return (
    <div className="bg-brand-500/10 border border-border rounded-xl p-4">
      <p className="text-brand-400 text-sm font-semibold mb-2">
        {t("pro_tips")}
      </p>
      <ul className="text-ui-7 text-xs space-y-1.5">
        <li>• {t("tip_print_size")}</li>
        <li>• {t("tip_checkout")}</li>
        <li>• {t("tip_laminate")}</li>
        <li>• {t("tip_receipts")}</li>
      </ul>
    </div>
  );
}
