"use client";

import type React from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { getCurrentHoursStatus } from "@/lib/profile/opening-hours";

type CurrentHoursStatus = NonNullable<
  ReturnType<typeof getCurrentHoursStatus>
>;

interface HoursStatusCardProps {
  currentStatus: CurrentHoursStatus;
  statusDetail: string;
}

export function HoursStatusCard({
  currentStatus,
  statusDetail,
}: HoursStatusCardProps): React.JSX.Element {
  const t = useTranslations("profile");

  return (
    <div
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg",
        currentStatus.isOpen
          ? "bg-emerald-500/10 border border-emerald-500/20"
          : "bg-muted",
      )}
    >
      {currentStatus.isOpen ? (
        <Sun className="h-5 w-5 text-emerald-400" />
      ) : (
        <Moon className="h-5 w-5 text-ui-7" />
      )}
      <div>
        <p
          className={cn(
            "text-sm font-medium",
            currentStatus.isOpen ? "text-emerald-400" : "text-ui-7",
          )}
        >
          {currentStatus.isOpen ? t("open_now") : t("currently_closed")}
        </p>
        <p className="text-xs text-muted-foreground">{statusDetail}</p>
      </div>
    </div>
  );
}
