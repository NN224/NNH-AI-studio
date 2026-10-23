"use client";

import type React from "react";
import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import type { LocationLimit } from "@/app/data/locations";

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
    <Card
      size="compact"
      role="status"
      aria-live="polite"
      className={cn(
        "flex-row items-center gap-4",
        "bg-ui-2/60 border-ui-12/10 text-ui-8",
        className,
      )}
    >
      <div className="flex items-start sm:items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0 text-blue-400">
          <Info className="w-5 h-5" aria-hidden="true" />
        </div>
        <p className="text-sm text-ui-8">
          {t("plan_covers", { count: locationLimit.max })}
        </p>
      </div>
    </Card>
  );
}
