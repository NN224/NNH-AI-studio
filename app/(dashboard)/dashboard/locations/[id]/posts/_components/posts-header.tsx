"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { PostsVerdict } from "@/lib/posts/posts-verdict";

interface PostsHeaderProps {
  verdict: PostsVerdict;
  /** Infinity when the plan has no monthly post limit */
  postsRemaining: number;
  postsLimit: number;
  aiWritesRemaining: number;
  aiWritesLimit: number;
}

/** Page title, the status of the posting rhythm, and what is left of this month's quota. */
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
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
      <div className="min-w-0 space-y-1.5">
        <h1 className="text-2xl font-semibold">{t("page_title")}</h1>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground tabular-nums">
          {needsYou ? (
            <Badge
              variant="outline"
              className="border-warning-border/40 bg-warning-bg/15 font-medium text-warning"
            >
              {t("verdict_needs_you")}
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="border-success-border/40 bg-success-bg/15 font-medium text-success"
            >
              {t("verdict_all_good")}
            </Badge>
          )}
          <span>
            {verdict.kind === "never"
              ? t("verdict_never")
              : verdict.kind === "stale"
                ? t("verdict_stale", { days: verdict.days })
                : t("verdict_recent", { days: verdict.days })}
          </span>
          {verdict.kind !== "never" && (
            <span>· {t("verdict_month", { count: verdict.monthCount })}</span>
          )}
        </p>
      </div>
      {parts.length > 0 && (
        <p className="text-xs text-muted-foreground tabular-nums">
          {t("quota_line", { parts: parts.join(" · ") })}
        </p>
      )}
    </header>
  );
}
