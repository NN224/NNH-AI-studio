"use client";

import type React from "react";
import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { LocationLimit } from "@/app/data/location-limit";

interface LocationLimitNoticeProps {
  locationLimit?: LocationLimit | null;
  className?: string;
}

/**
 * Notice banner displayed when user has reached or exceeded their plan's location limit.
 * Informational only: the page's single "Add location" button carries the action.
 */
export function LocationLimitNotice({
  locationLimit,
  className,
}: LocationLimitNoticeProps): React.JSX.Element | null {
  const t = useTranslations("location_limit");

  if (
    !locationLimit ||
    locationLimit.max === null ||
    locationLimit.connected < locationLimit.max
  ) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center gap-3 px-4 py-2.5 rounded-xl border border-info-border/30 bg-info-bg/5 text-ui-8 text-xs",
        className,
      )}
    >
      <Info className="size-4 text-info shrink-0" aria-hidden="true" />
      <p className="flex-1 text-ui-7">
        {t("plan_covers", { count: locationLimit.max })}
      </p>
    </div>
  );
}
