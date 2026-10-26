import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import type { TopicType } from "./post-type-fields";
import { CTA_LABEL_KEYS, isPostCtaType } from "@/lib/posts/post-cta";

interface PostPreviewCardProps {
  summary: string;
  imageUrl: string | null;
  topicType: TopicType;
  eventTitle: string;
  ctaType: string;
}

/** The post as it would look on Google, driven by the composer's own state. */
export function PostPreviewCard({
  summary,
  imageUrl,
  topicType,
  eventTitle,
  ctaType,
}: PostPreviewCardProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const text = summary.trim();
  const title = topicType !== "STANDARD" ? eventTitle.trim() : "";
  const ctaKey =
    topicType !== "OFFER" && isPostCtaType(ctaType)
      ? CTA_LABEL_KEYS[ctaType]
      : undefined;

  return (
    <Card size="compact" className="gap-3">
      <h2 className="text-sm font-semibold">{t("side_preview_title")}</h2>
      {text === "" && imageUrl === null ? (
        <p className="text-sm text-muted-foreground">
          {t("side_preview_empty")}
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          {imageUrl !== null && (
            <img
              src={imageUrl}
              alt={t("image_preview")}
              className="aspect-video w-full object-cover"
            />
          )}
          <div className="space-y-2 p-3">
            {topicType !== "STANDARD" && (
              <span className="text-xs font-medium text-muted-foreground">
                {topicType === "EVENT" ? t("type_event") : t("type_offer")}
              </span>
            )}
            {title !== "" && (
              <p dir="auto" className="text-sm font-semibold">
                {title}
              </p>
            )}
            <p
              dir="auto"
              className="line-clamp-6 whitespace-pre-wrap break-words text-sm"
            >
              {text}
            </p>
            {ctaKey !== undefined && (
              <span className="block w-fit rounded-full border px-3 py-1 text-xs font-medium">
                {t(ctaKey)}
              </span>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
