"use client";

import type React from "react";
import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LocationLimit } from "@/app/data/locations";

export interface LocationLimitNoticeProps {
  locationLimit?: LocationLimit | null;
  className?: string;
}

/**
 * Notice banner displayed when user has reached or exceeded their plan's location limit.
 * Alerts user that extra Google locations were not imported and provides an upgrade action.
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
        "flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl",
        "bg-zinc-900/60 border border-white/10 text-zinc-300",
        className,
      )}
    >
      <div className="flex items-start sm:items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0 text-blue-400">
          <Info className="w-5 h-5" aria-hidden="true" />
        </div>
        <p className="text-sm text-zinc-300">
          {t("plan_covers", { count: locationLimit.max })}
        </p>
      </div>
      <Button
        size="sm"
        className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white font-medium shrink-0"
        asChild
      >
        <Link href="/dashboard/settings?tab=billing">{t("add_locations")}</Link>
      </Button>
    </div>
  );
}
