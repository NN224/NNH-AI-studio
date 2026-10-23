"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

export function useUpgradeToast(): (data: { upgradeUrl?: unknown }) => void {
  const tPlan = useTranslations("plan");
  const router = useRouter();

  return useCallback(
    (data: { upgradeUrl?: unknown }): void => {
      toast.error(tPlan("upgrade_required_title"), {
        description: tPlan("upgrade_required_desc"),
        action: {
          label: tPlan("upgrade_cta"),
          onClick: () =>
            router.push(
              typeof data.upgradeUrl === "string"
                ? data.upgradeUrl
                : "/pricing",
            ),
        },
      });
    },
    [tPlan, router],
  );
}
