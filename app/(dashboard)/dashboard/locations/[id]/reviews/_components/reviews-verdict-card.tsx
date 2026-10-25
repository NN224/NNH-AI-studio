"use client";

import React from "react";
import { FileText, Bot, QrCode } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { ReviewsVerdict } from "@/lib/reviews/review-verdict";

interface ReviewsVerdictCardProps {
  verdict: ReviewsVerdict;
  waitingCount: number;
  repliesRemaining: number;
  repliesLimit: number;
  autoReplyEnabled: boolean;
  onShowLowStar: () => void;
  onShowPending: () => void;
  onOpenTemplates: () => void;
  onOpenAutoReply: () => void;
  onOpenGetReviews: () => void;
}

export function ReviewsVerdictCard({
  verdict,
  waitingCount,
  repliesRemaining,
  repliesLimit,
  autoReplyEnabled,
  onShowLowStar,
  onShowPending,
  onOpenTemplates,
  onOpenAutoReply,
  onOpenGetReviews,
}: ReviewsVerdictCardProps): React.JSX.Element {
  const t = useTranslations("reviews_page");
  const hasQuota = Number.isFinite(repliesLimit);

  return (
    <Card size="compact" className="gap-4 tabular-nums">
      <div className="space-y-2">
        {verdict.kind === "clear" ? (
          <Badge
            variant="outline"
            className="border-success-border/40 bg-success-bg/15 font-medium text-success"
          >
            {t("verdict_all_good")}
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="border-warning-border/40 bg-warning-bg/15 font-medium text-warning"
          >
            {t("verdict_needs_you")}
          </Badge>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-xl text-sm font-medium text-foreground">
            {verdict.kind === "low_star"
              ? t("verdict_low_star", { count: verdict.count })
              : verdict.kind === "other"
                ? t("verdict_other", { count: verdict.count })
                : t("verdict_clear")}
          </p>
          {verdict.kind !== "clear" && (
            <Button
              variant="outline"
              size="sm"
              onClick={
                verdict.kind === "low_star" ? onShowLowStar : onShowPending
              }
            >
              {verdict.kind === "low_star"
                ? t("verdict_show_low_star")
                : t("verdict_show_pending")}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {t("verdict_waiting", { count: waitingCount })}
          {hasQuota &&
            ` · ${t("verdict_ai_left", { count: repliesRemaining })}`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={onOpenTemplates}>
          <FileText className="h-3.5 w-3.5" />
          <span>{t("templates_button")}</span>
        </Button>
        <Button variant="outline" size="sm" onClick={onOpenAutoReply}>
          <Bot className="h-3.5 w-3.5" />
          <span>
            {t("auto_reply_button", {
              status: autoReplyEnabled
                ? t("auto_reply_on")
                : t("auto_reply_off"),
            })}
          </span>
        </Button>
        <Button variant="outline" size="sm" onClick={onOpenGetReviews}>
          <QrCode className="h-3.5 w-3.5" />
          <span>{t("get_reviews_button")}</span>
        </Button>
      </div>
    </Card>
  );
}
