import type React from "react";
import { Newspaper } from "lucide-react";
import { useTranslations } from "next-intl";
import type { OverviewHubData } from "@/app/data/overview-hub";
import { postsVerdict } from "@/lib/overview/hub-verdicts";
import { OverviewCard } from "./overview-card";

interface PostsCardProps {
  href: string;
  daysSinceLastPost: number | null;
  suggestion: OverviewHubData["suggestion"];
}

export function PostsCard({
  href,
  daysSinceLastPost,
  suggestion,
}: PostsCardProps): React.JSX.Element {
  const t = useTranslations("overview_hub");
  const verdict = postsVerdict(daysSinceLastPost);
  const days = daysSinceLastPost ?? 0;
  const sentence =
    daysSinceLastPost === null
      ? t("posts_none")
      : verdict === "good"
        ? t("posts_good", { days })
        : t("posts_stale", { days });

  return (
    <OverviewCard
      icon={Newspaper}
      tone="info"
      title={t("posts_title")}
      verdict={verdict}
      sentence={sentence}
      buttonLabel={suggestion ? t("posts_button_ready") : t("posts_button")}
      href={suggestion ? `${href}?suggestion=${suggestion.id}` : href}
    >
      {suggestion ? (
        <div className="rounded-lg border bg-ui-2 p-3">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">
            {t("posts_ready")}
          </p>
          {suggestion.imageUrl !== null ? (
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md bg-ui-3">
              {/* Suggestion images can come from any host, so no optimizer here. */}
              <img
                src={suggestion.imageUrl}
                alt=""
                className="size-full object-cover"
              />
              {suggestion.imageFromPhotos ? (
                <span className="absolute start-2 top-2 rounded-full bg-ui-12/70 px-2 py-0.5 text-xs text-ui-1">
                  {t("posts_from_photos")}
                </span>
              ) : null}
            </div>
          ) : null}
          <p className="mt-3 line-clamp-2 text-sm">{suggestion.content}</p>
        </div>
      ) : null}
    </OverviewCard>
  );
}
