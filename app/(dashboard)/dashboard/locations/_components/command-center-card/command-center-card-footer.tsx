"use client";

import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale, useTranslations } from "next-intl";
import { MessageSquare, ArrowRight, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LocationData } from "../location-card";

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
    <div className="p-3 bg-muted/20 border-t border-border/50 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        {/* Main Action: Go to Dashboard */}
        <Button
          size="sm"
          className="flex-1 justify-between gap-1.5"
          disabled={isPaused}
          asChild
        >
          <Link
            href={`/dashboard/locations/${location.id}/overview`}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="flex items-center gap-1.5">
              <LayoutDashboard className="size-3.5" />
              <span>{t("view_dashboard")}</span>
            </span>
            <ArrowRight className="size-3.5 rtl:rotate-180" />
          </Link>
        </Button>

        {/* Secondary: Reply to Reviews */}
        <Button
          variant="outline"
          size="sm"
          disabled={isPaused}
          asChild
          onClick={(e) => e.stopPropagation()}
        >
          <Link href={`/dashboard/locations/${location.id}/reviews`}>
            <MessageSquare className="size-3.5" />
            <span className="hidden sm:inline">{t("reply_to_reviews")}</span>
          </Link>
        </Button>
      </div>

      <div className="flex items-center justify-between text-2xs text-muted-foreground px-0.5">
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
