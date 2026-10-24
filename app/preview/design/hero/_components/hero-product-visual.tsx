import type React from "react";
import { useTranslations } from "next-intl";
import { CalendarClock, Check, MessageSquareText, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// The hero's picture: the product itself (a reviews inbox), not a dark phone mock-up. Two small
// cards float over its corners with the two other reasons to sign up: rank and holiday hours.

function Stars({ count }: { count: number }): React.ReactElement {
  return (
    <span className="flex gap-0.5" aria-label={`${count}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={
            i <= count ? "size-3.5 fill-brand text-brand" : "size-3.5 text-ui-4"
          }
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

interface ReviewRowProps {
  initial: string;
  name: string;
  when: string;
  text: string;
  reply: string;
  stars: number;
  draft: boolean;
}

function ReviewRow({
  initial,
  name,
  when,
  text,
  reply,
  stars,
  draft,
}: ReviewRowProps): React.ReactElement {
  const t = useTranslations("home_story.reviews");
  return (
    <div className="space-y-3 border-b border-border/60 px-5 py-4 last:border-b-0">
      <div className="flex items-center gap-3">
        <span className="flex size-8 items-center justify-center rounded-full bg-muted text-sm font-semibold text-foreground">
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <p
            className="truncate text-sm font-semibold text-foreground"
            dir="auto"
          >
            {name}
          </p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Stars count={stars} />
            <span>{when}</span>
          </div>
        </div>
        <Badge
          variant="outline"
          className={draft ? "text-warning" : "text-success"}
        >
          {draft ? t("draft") : t("published")}
        </Badge>
      </div>
      <p className="text-sm text-foreground" dir="auto">
        {text}
      </p>
      <div className="rounded-lg border border-border/60 bg-muted/50 p-3">
        <p className="mb-1 text-xs font-semibold text-muted-foreground">
          {t("owner_reply")}
        </p>
        <p className="text-sm text-foreground" dir="auto">
          {reply}
        </p>
        {draft ? (
          <div className="mt-3 flex gap-2">
            <Button size="sm" tabIndex={-1}>
              {t("approve")}
            </Button>
            <Button size="sm" variant="outline" tabIndex={-1}>
              {t("edit")}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function RankCard(): React.ReactElement {
  const t = useTranslations("home_story.compare");
  return (
    <Card size="compact" className="w-72 gap-2 p-4 shadow-lg">
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold tabular-nums text-foreground">
          #6
        </span>
        <span className="text-xs tabular-nums text-muted-foreground">/ 17</span>
        <span className="ms-auto text-xs text-muted-foreground">
          {t("rows.you")}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{t("rank_line")}</p>
      <span className="block h-1.5 rounded-full bg-muted">
        <span className="block h-full w-[65%] rounded-full bg-brand" />
      </span>
    </Card>
  );
}

function HoursCard(): React.ReactElement {
  const t = useTranslations("home_story.seasons");
  return (
    <Card
      size="compact"
      className="w-60 flex-row items-center gap-3 p-4 shadow-lg"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <CalendarClock className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">
          {t("items.ramadan.name")}
        </p>
        <p className="text-xs tabular-nums text-muted-foreground" dir="ltr">
          {t("items.ramadan.hours")}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-success">
          <Check className="size-3" aria-hidden="true" /> {t("saved")}
        </p>
      </div>
    </Card>
  );
}

export function HeroProductVisual(): React.ReactElement {
  const t = useTranslations("home_story.reviews");
  return (
    <div
      className="relative mx-auto w-full max-w-xl sm:pt-14 sm:pb-10 lg:max-w-none"
      aria-hidden="true"
    >
      <Card className="gap-0 overflow-hidden p-0 shadow-xl">
        <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
          <span className="size-2.5 rounded-full bg-ui-4" />
          <span className="size-2.5 rounded-full bg-ui-4" />
          <span className="size-2.5 rounded-full bg-ui-4" />
          <span
            className="ms-3 rounded-md bg-muted px-3 py-1 text-xs text-muted-foreground"
            dir="ltr"
          >
            nnh.ae/dashboard
          </span>
        </div>
        <div className="flex items-center gap-2 px-5 pt-4 text-sm font-semibold text-foreground">
          <MessageSquareText className="size-4 text-muted-foreground" />
          {t("point_1")}
        </div>
        <ReviewRow
          initial="ح"
          name={t("items.a.name")}
          when={t("items.a.when")}
          text={t("items.a.text")}
          reply={t("items.a.reply")}
          stars={5}
          draft={false}
        />
        <ReviewRow
          initial="J"
          name={t("items.b.name")}
          when={t("items.b.when")}
          text={t("items.b.text")}
          reply={t("items.b.reply")}
          stars={4}
          draft
        />
      </Card>
      <div className="absolute top-0 -start-4 hidden sm:block lg:-start-10">
        <RankCard />
      </div>
      <div className="absolute bottom-0 -end-4 hidden sm:block lg:-end-8">
        <HoursCard />
      </div>
    </div>
  );
}
