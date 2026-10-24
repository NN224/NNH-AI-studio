"use client";

import type React from "react";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import type { SpecialHour } from "../../hooks/use-profile-data";
import { formatDate, formatTime } from "./hours-helpers";

interface SpecialHoursListProps {
  specialHours: SpecialHour[];
}

export function SpecialHoursList({
  specialHours,
}: SpecialHoursListProps): React.JSX.Element {
  const t = useTranslations("profile");

  return (
    <div className="mt-3 pt-3 border-t border-ui-12/5">
      <div className="flex items-center gap-2 mb-2">
        <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">
          {t("special_hours")}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {specialHours.slice(0, 3).map((special, i) => {
          const isClosed = special.isClosed === true;

          return (
            <Badge
              key={i}
              variant="outline"
              className={cn("tabular-nums", isClosed && "text-danger")}
            >
              {formatDate(special.startDate)}
              {isClosed
                ? ` - ${t("closed")}`
                : ` - ${formatTime(special.openTime)}-${formatTime(special.closeTime)}`}
            </Badge>
          );
        })}
        {specialHours.length > 3 && (
          <span className="text-2xs text-muted-foreground">
            {t("more_special_hours", { count: specialHours.length - 3 })}
          </span>
        )}
      </div>
    </div>
  );
}
