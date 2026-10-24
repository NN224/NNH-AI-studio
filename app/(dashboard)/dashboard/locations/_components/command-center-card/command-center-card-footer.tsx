"use client";

import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale, useTranslations } from "next-intl";
import { MessageSquare, Edit } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { LocationData } from "../location-card";

// Helper function to format time ago
function formatTimeAgo(
  date: Date,
  locale: string,
  t: (key: string, values?: Record<string, string | number>) => string,
): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return t("just_now");
  if (diffMins < 60) return t("minutes_ago", { count: diffMins });
  if (diffHours < 24) return t("hours_ago", { count: diffHours });
  if (diffDays < 7) return t("days_ago", { count: diffDays });

  return date.toLocaleDateString(locale);
}

interface CommandCenterCardFooterProps {
  readonly location: LocationData;
  readonly isPaused: boolean;
}

export function CommandCenterCardFooter({
  location,
  isPaused,
}: CommandCenterCardFooterProps): React.JSX.Element {
  const t = useTranslations("commandCenter");
  const locale = useLocale();

  return (
    <div className="p-3 bg-ui-3/30 border-t border-ui-12/5 flex flex-wrap items-center justify-between gap-2">
      <div
        className={cn(
          "flex flex-wrap items-center gap-2",
          isPaused && "invisible",
        )}
      >
        <Button variant="outline" size="sm" asChild>
          <Link href={`/dashboard/locations/${location.id}/reviews`}>
            <MessageSquare className="size-3.5" />
            {t("reply_to_reviews")}
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/dashboard/locations/${location.id}/profile`}>
            <Edit className="size-3.5" />
            {t("edit_profile")}
          </Link>
        </Button>
      </div>

      <div className="flex items-center gap-2 text-xs text-ui-6">
        <span>
          {location.lastSyncAt !== null && location.lastSyncAt !== undefined
            ? t("last_synced", {
                time: formatTimeAgo(new Date(location.lastSyncAt), locale, t),
              })
            : t("never_synced")}
        </span>
      </div>
    </div>
  );
}
