"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { PostsVerdict } from "@/lib/posts/posts-verdict";

interface PostsVerdictCardProps {
  verdict: PostsVerdict;
}

export function PostsVerdictCard({
  verdict,
}: PostsVerdictCardProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const needsYou = verdict.kind !== "recent";

  return (
    <Card size="compact" className="gap-2 tabular-nums">
      {needsYou ? (
        <Badge
          variant="outline"
          className="w-fit border-warning-border/40 bg-warning-bg/15 font-medium text-warning"
        >
          {t("verdict_needs_you")}
        </Badge>
      ) : (
        <Badge
          variant="outline"
          className="w-fit border-success-border/40 bg-success-bg/15 font-medium text-success"
        >
          {t("verdict_all_good")}
        </Badge>
      )}
      <p className="max-w-xl text-sm font-medium text-foreground">
        {verdict.kind === "never"
          ? t("verdict_never")
          : verdict.kind === "stale"
            ? t("verdict_stale", { days: verdict.days })
            : t("verdict_recent", { days: verdict.days })}
      </p>
      {verdict.kind !== "never" && (
        <p className="text-xs text-muted-foreground">
          {t("verdict_month", { count: verdict.monthCount })}
        </p>
      )}
    </Card>
  );
}
