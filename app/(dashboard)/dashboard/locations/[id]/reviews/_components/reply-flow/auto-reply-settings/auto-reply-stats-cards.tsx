"use client";

import type { JSX } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import type { AutoReplyStats } from "./auto-reply-settings-helpers";

interface AutoReplyStatsCardsProps {
  stats: AutoReplyStats;
}

export function AutoReplyStatsCards({
  stats,
}: AutoReplyStatsCardsProps): JSX.Element {
  const t = useTranslations("auto_reply_settings");

  return (
    <div className="grid grid-cols-2 gap-2 tabular-nums">
      <Card size="compact" className="p-2 text-center">
        <span className="text-success text-lg font-bold block">
          {stats.repliesSentToday}
        </span>
        <span className="text-ui-6 text-2xs">{t("sent_today")}</span>
      </Card>
      <Card size="compact" className="p-2 text-center">
        <span
          className={cn(
            "text-lg font-bold block",
            stats.pendingApproval > 0 ? "text-warning" : "text-ui-7",
          )}
        >
          {stats.pendingApproval}
        </span>
        <span className="text-ui-6 text-2xs">{t("pending_approval")}</span>
      </Card>
    </div>
  );
}
