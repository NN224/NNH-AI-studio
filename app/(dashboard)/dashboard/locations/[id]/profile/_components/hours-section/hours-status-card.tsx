"use client";

import type React from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { useTranslations } from "next-intl";
import type { getCurrentHoursStatus } from "@/lib/profile/opening-hours";

type CurrentHoursStatus = NonNullable<ReturnType<typeof getCurrentHoursStatus>>;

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
    <Card size="compact" className="flex-row items-center gap-3 p-3">
      {currentStatus.isOpen ? (
        <Sun className="h-5 w-5 text-success" />
      ) : (
        <Moon className="h-5 w-5 text-ui-7" />
      )}
      <div>
        <p
          className={cn(
            "text-sm font-medium",
            currentStatus.isOpen ? "text-success" : "text-ui-7",
          )}
        >
          {currentStatus.isOpen ? t("open_now") : t("currently_closed")}
        </p>
        <p className="text-xs text-muted-foreground">{statusDetail}</p>
      </div>
    </Card>
  );
}
