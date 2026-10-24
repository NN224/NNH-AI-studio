"use client";

import React from "react";
import { Star, FileText, Bot, QrCode, MessageSquare } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Stats } from "../_types";

interface ReviewsSummaryBarProps {
  stats: Stats | null;
  repliesRemaining: number;
  repliesLimit: number;
  autoReplyEnabled: boolean;
  onOpenTemplates: () => void;
  onOpenAutoReply: () => void;
  onOpenGetReviews: () => void;
}

export function ReviewsSummaryBar({
  stats,
  repliesRemaining,
  repliesLimit,
  autoReplyEnabled,
  onOpenTemplates,
  onOpenAutoReply,
  onOpenGetReviews,
}: ReviewsSummaryBarProps): React.JSX.Element {
  const t = useTranslations("reviews_page");

  const totalCount = stats?.totalCount ?? 0;
  const averageRating = (stats?.averageRating ?? 0).toFixed(1);
  const pendingCount = stats?.pendingCount ?? 0;
  const replyRate =
    totalCount > 0
      ? Math.round(((stats?.repliedCount ?? 0) / totalCount) * 100)
      : 100;

  const showLimitedQuota = Number.isFinite(repliesLimit);

  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 p-3.5 bg-ui-2/40 border border-border rounded-xl">
      {/* Metrics section */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Rating & count */}
        <div className="flex items-center gap-1.5 pe-3 border-e border-border">
          <Star className="h-4 w-4 fill-warning-bg text-warning" />
          <span className="text-sm font-semibold text-ui-12">
            {averageRating}
          </span>
          <span className="text-xs text-ui-7">
            {t("total_reviews_count", { count: totalCount })}
          </span>
        </div>

        {/* Reply rate */}
        <Badge
          variant="outline"
          className="border-border text-ui-8 text-xs py-0.5 px-2 font-normal"
        >
          {t("reply_rate_metric", { rate: replyRate })}
        </Badge>

        {/* Need reply */}
        <Badge
          variant="outline"
          className={
            pendingCount > 0
              ? "border-warning-border/40 bg-warning-bg/10 text-warning text-xs py-0.5 px-2 font-normal flex items-center gap-1"
              : "border-border text-ui-7 text-xs py-0.5 px-2 font-normal flex items-center gap-1"
          }
        >
          <MessageSquare className="h-3 w-3" />
          <span>{t("need_reply", { count: pendingCount })}</span>
        </Badge>

        {/* AI replies left (for limited plans) */}
        {showLimitedQuota && (
          <span className="text-xs text-ui-7 font-medium">
            {t("ai_replies_left", {
              remaining: repliesRemaining,
              limit: repliesLimit,
            })}
          </span>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenTemplates}
          className="h-8 gap-1.5 border-border bg-ui-3/40 text-xs text-ui-8 hover:text-ui-12 hover:bg-ui-3"
        >
          <FileText className="h-3.5 w-3.5 text-ui-7" />
          <span>{t("templates_button")}</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onOpenAutoReply}
          className="h-8 gap-1.5 border-border bg-ui-3/40 text-xs text-ui-8 hover:text-ui-12 hover:bg-ui-3"
        >
          <Bot className="h-3.5 w-3.5 text-ui-7" />
          <span>
            {t("auto_reply_button", {
              status: autoReplyEnabled
                ? t("auto_reply_on")
                : t("auto_reply_off"),
            })}
          </span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onOpenGetReviews}
          className="h-8 gap-1.5 border-border bg-ui-3/40 text-xs text-ui-8 hover:text-ui-12 hover:bg-ui-3"
        >
          <QrCode className="h-3.5 w-3.5 text-ui-7" />
          <span>{t("get_reviews_button")}</span>
        </Button>
      </div>
    </div>
  );
}
