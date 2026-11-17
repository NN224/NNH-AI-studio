import { useFormatter, useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import type { LocationPostDisplayItem } from "@/app/data/posts";
import { PostPreviewCard } from "./post-preview-card";
import { daysSinceStale, getLatestPublished } from "./post-recency";
import type { TopicType } from "./post-type-fields";

interface PostsSideColumnProps {
  posts: LocationPostDisplayItem[];
  summary: string;
  imageUrl: string | null;
  topicType: TopicType;
  eventTitle: string;
  ctaType: string;
  businessName: string;
}

const TYPE_KEYS: Record<TopicType, string> = {
  STANDARD: "type_update",
  EVENT: "type_event",
  OFFER: "type_offer",
};

/** Sticky column: live preview, the last three published posts, a nudge after a quiet week. */
export function PostsSideColumn({
  posts,
  ...preview
}: PostsSideColumnProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const format = useFormatter();
  const recent = getLatestPublished(posts);
  const staleDays = daysSinceStale(recent);

  return (
    <aside className="space-y-4 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
      <PostPreviewCard {...preview} />
      <Card size="compact" className="gap-3">
        <h2 className="text-sm font-semibold">{t("side_recent_title")}</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("side_recent_empty")}
          </p>
        ) : (
          <ul className="space-y-3">
            {recent.map((post) => (
              <li key={post.id} className="min-w-0">
                <p className="truncate text-sm">
                  {post.summary.split("\n")[0]}
                </p>
                <p className="text-xs text-muted-foreground">
                  {format.dateTime(new Date(post.publishedAt as string), {
                    dateStyle: "medium",
                  })}
                  {" · "}
                  {t(TYPE_KEYS[post.topicType])}
                </p>
              </li>
            ))}
          </ul>
        )}
        {staleDays !== null && (
          <p className="border-t pt-3 text-xs text-muted-foreground">
            {t("side_reminder", { days: staleDays })}
          </p>
        )}
      </Card>
    </aside>
  );
}
