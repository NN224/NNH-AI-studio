"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { postBulkThanksAction } from "@/app/actions/review-bulk-thanks";
import type { ReviewTriage, StarOnlyReview } from "@/app/data/review-triage";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { StarRating } from "@/components/ui/star-rating";
import { logError } from "@/lib/logger";
import {
  STARTER_TEMPLATES,
  fillStarterTemplate,
} from "@/lib/reviews/starter-templates";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "./reply-flow/review-card-new/review-card-helpers";

interface StarOnlyGroupProps {
  locationId: string;
  businessName: string;
  starOnly: ReviewTriage["starOnly"];
  onReply: (review: StarOnlyReview) => void;
  /** Called after replies were posted so the list and counts reload. */
  onSent: () => void;
}

export function StarOnlyGroup({
  locationId,
  businessName,
  starOnly,
  onReply,
  onSent,
}: StarOnlyGroupProps): React.JSX.Element {
  const t = useTranslations("reviews_page");
  const tCard = useTranslations("review_card");
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [sending, setSending] = useState(false);
  const language = useLocale() === "ar" ? "ar" : "en";
  const starterTexts = STARTER_TEMPLATES.filter(
    (s) => s.starOnly && s.minRating === 4,
  ).map((s) => ({
    id: s.id,
    text: fillStarterTemplate(s.content[language], { businessName }),
  }));
  const [text, setText] = useState(
    starOnly.defaultThanks ?? starterTexts[0].text,
  );

  const summary = ([5, 4, 3] as const)
    .filter((stars) => starOnly.breakdown[stars] > 0)
    .map((stars) =>
      t("star_only_breakdown_item", {
        count: starOnly.breakdown[stars],
        stars,
      }),
    )
    .join(", ");

  const send = async (): Promise<void> => {
    setSending(true);
    try {
      const result = await postBulkThanksAction({
        locationId,
        reviewIds: starOnly.rows.map((r) => r.id),
        text,
      });
      if (!result.success || !result.data) {
        toast.error(result.error || t("star_only_send_failed"));
        return;
      }
      const { sent, failed, reconnect } = result.data;
      if (reconnect) toast.error(t("google_reconnect_toast"));
      else if (failed > 0)
        toast.error(t("star_only_partial_toast", { sent, failed }));
      else toast.success(t("star_only_sent_toast", { count: sent }));
      setPreview(false);
      onSent();
    } catch (err) {
      logError("Bulk thanks error:", err);
      toast.error(t("star_only_send_failed"));
    } finally {
      setSending(false);
    }
  };

  return (
    <Card size="compact" className="gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {t("star_only_title", { count: starOnly.count })}
          </p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {summary}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? t("star_only_hide") : t("star_only_show")}
            <ChevronDown className={cn("size-3.5", open && "rotate-180")} />
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={preview}
            onClick={() => setPreview((v) => !v)}
          >
            {t("star_only_thank_all")}
          </Button>
        </div>
      </div>
      {starOnly.lowStarCount > 0 && (
        <p className="text-xs text-muted-foreground">
          {t("star_only_low_star_note")}
        </p>
      )}
      {preview && (
        <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-3">
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">
              {t("star_only_starters_label")}
            </p>
            <div className="flex flex-wrap gap-2">
              {starterTexts.map((s) => (
                <Button
                  key={s.id}
                  variant="outline"
                  size="sm"
                  aria-pressed={text === s.text}
                  className="h-auto max-w-full whitespace-normal text-start"
                  onClick={() => setText(s.text)}
                >
                  {s.text}
                </Button>
              ))}
            </div>
          </div>
          <Textarea
            dir="auto"
            value={text}
            maxLength={4096}
            onChange={(e) => setText(e.target.value)}
            aria-label={t("star_only_text_label")}
          />
          <p className="text-xs text-muted-foreground">
            {t("star_only_public_note")}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={sending || text.trim() === ""}
              onClick={() => void send()}
            >
              {t("star_only_send", { count: starOnly.rows.length })}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={sending}
              onClick={() => setPreview(false)}
            >
              {t("star_only_cancel")}
            </Button>
          </div>
        </div>
      )}
      {open && (
        <ul className="divide-y divide-border">
          {starOnly.rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-2">
              <Avatar className="size-7">
                <AvatarFallback className="bg-muted text-xs font-semibold text-foreground">
                  {r.reviewerName.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <span
                dir="auto"
                className="min-w-0 flex-1 truncate text-sm text-foreground"
              >
                {r.reviewerName}
              </span>
              <StarRating rating={r.starRating} />
              <span className="hidden w-24 shrink-0 text-xs text-muted-foreground sm:block">
                {formatRelativeTime(new Date(r.createTime), tCard)}
              </span>
              <Button variant="ghost" size="xs" onClick={() => onReply(r)}>
                {t("star_only_reply")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
