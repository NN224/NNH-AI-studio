"use client";

import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Megaphone,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import type { LucideIcon } from "lucide-react";
import type { PostsVerdict } from "@/lib/posts/posts-verdict";

interface PostsHeaderProps {
  verdict: PostsVerdict;
  /** Infinity when the plan has no monthly post limit */
  postsRemaining: number;
  postsLimit: number;
  aiWritesRemaining: number;
  aiWritesLimit: number;
}

function StatTile({
  icon,
  tone,
  value,
  label,
}: {
  icon: LucideIcon;
  tone: IconChipTone;
  value: string;
  label: string;
}): React.JSX.Element {
  return (
    <Card size="compact" className="flex-row items-center gap-4 p-5">
      <IconChip icon={icon} tone={tone} className="size-11" />
      <div className="min-w-0">
        <p className="text-3xl font-semibold leading-none tabular-nums">
          {value}
        </p>
        <p className="mt-1.5 text-sm text-muted-foreground">{label}</p>
      </div>
    </Card>
  );
}

/** Page title, then the posting rhythm as three tiles: days since the last post, posts this month, what to do. */
export function PostsHeader({
  verdict,
  postsRemaining,
  postsLimit,
  aiWritesRemaining,
  aiWritesLimit,
}: PostsHeaderProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const needsYou = verdict.kind !== "recent";

  // One muted line; a part the plan does not limit is left out.
  const parts: string[] = [];
  if (Number.isFinite(postsLimit)) {
    parts.push(
      t("quota_posts_left", { remaining: postsRemaining, limit: postsLimit }),
    );
  }
  if (Number.isFinite(aiWritesLimit)) {
    parts.push(t("quota_ai_left", { remaining: aiWritesRemaining }));
  }

  return (
    <header className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">
            {t("page_title")}
          </h1>
          <p className="text-base text-muted-foreground">
            {t("composer_description")}
          </p>
        </div>
        {parts.length > 0 && (
          <p className="text-sm text-muted-foreground tabular-nums">
            {t("quota_line", { parts: parts.join(" · ") })}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.6fr]">
        <StatTile
          icon={CalendarClock}
          tone={needsYou ? "warning" : "success"}
          value={verdict.kind === "never" ? "—" : String(verdict.days)}
          label={t("stat_days_since")}
        />
        <StatTile
          icon={Megaphone}
          tone="info"
          value={verdict.kind === "never" ? "0" : String(verdict.monthCount)}
          label={t("stat_this_month")}
        />
        <Card
          size="compact"
          className={
            needsYou
              ? "flex-row items-center gap-4 border-warning-border/40 bg-warning-bg/10 p-5 sm:col-span-2 lg:col-span-1"
              : "flex-row items-center gap-4 border-success-border/40 bg-success-bg/10 p-5 sm:col-span-2 lg:col-span-1"
          }
        >
          <IconChip
            icon={needsYou ? AlertCircle : CheckCircle2}
            tone={needsYou ? "warning" : "success"}
            className="size-11"
          />
          <div className="min-w-0 space-y-0.5">
            <p
              className={
                needsYou
                  ? "text-sm font-semibold text-warning"
                  : "text-sm font-semibold text-success"
              }
            >
              {needsYou ? t("verdict_needs_you") : t("verdict_all_good")}
            </p>
            <p className="text-base font-medium text-foreground tabular-nums">
              {verdict.kind === "never"
                ? t("verdict_never")
                : verdict.kind === "stale"
                  ? t("verdict_stale", { days: verdict.days })
                  : t("verdict_recent", { days: verdict.days })}
            </p>
          </div>
        </Card>
      </div>
    </header>
  );
}
