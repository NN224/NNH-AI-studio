"use client";

import type { JSX } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { AutoReplyStats } from "./auto-reply-settings-helpers";

interface AutoReplyStatsCardsProps {
  stats: AutoReplyStats;
}

export function AutoReplyStatsCards({
  stats,
}: AutoReplyStatsCardsProps): JSX.Element {
  const t = useTranslations("auto_reply_settings");

  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="bg-ui-2/50 rounded-lg p-2 text-center">
        <span className="text-emerald-400 text-lg font-bold block">
          {stats.repliesSentToday}
        </span>
        <span className="text-ui-6 text-2xs">{t("sent_today")}</span>
      </div>
      <div className="bg-ui-2/50 rounded-lg p-2 text-center">
        <span
          className={cn(
            "text-lg font-bold block",
            stats.pendingApproval > 0 ? "text-amber-400" : "text-ui-7",
          )}
        >
          {stats.pendingApproval}
        </span>
        <span className="text-ui-6 text-2xs">{t("pending_approval")}</span>
      </div>
    </div>
  );
}
