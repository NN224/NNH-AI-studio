import { useTranslations } from "next-intl";
import { Eye } from "lucide-react";
import { Card } from "@/components/ui/card";
import { IconChip } from "@/components/ui/icon-chip";
import type { TopicType } from "./post-type-fields";
import { CTA_LABEL_KEYS, isPostCtaType } from "@/lib/posts/post-cta";

interface PostPreviewCardProps {
  summary: string;
  imageUrl: string | null;
  topicType: TopicType;
  eventTitle: string;
  ctaType: string;
  businessName: string;
}

/** The post as it would look on Google, driven by the composer's own state. */
export function PostPreviewCard({
  summary,
  imageUrl,
  topicType,
  eventTitle,
  ctaType,
  businessName,
}: PostPreviewCardProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const text = summary.trim();
  const title = topicType !== "STANDARD" ? eventTitle.trim() : "";
  const ctaKey =
    topicType !== "OFFER" && isPostCtaType(ctaType)
      ? CTA_LABEL_KEYS[ctaType]
      : undefined;

  return (
    <Card size="compact" className="gap-4 p-5">
      <h2 className="flex items-center gap-3 text-lg font-semibold">
        <IconChip icon={Eye} tone="info" />
        {t("side_preview_title")}
      </h2>
      {/* The grey panel is the page behind the post, as on a Google profile. */}
      <div className="rounded-2xl bg-ui-1 p-3">
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <div className="flex items-center gap-3 p-3">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-brand"
            >
              {businessName.trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p dir="auto" className="truncate text-sm font-semibold">
                {businessName}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("preview_posted_now")}
              </p>
            </div>
          </div>
          {imageUrl !== null ? (
            <img
              src={imageUrl}
              alt={t("image_preview")}
              className="aspect-[4/3] w-full object-cover"
            />
          ) : null}
          <div className="space-y-2.5 p-4">
            {topicType !== "STANDARD" && (
              <span className="inline-block rounded-full bg-info-bg/10 px-2.5 py-0.5 text-xs font-medium text-info">
                {topicType === "EVENT" ? t("type_event") : t("type_offer")}
              </span>
            )}
            {title !== "" && (
              <p dir="auto" className="text-base font-semibold">
                {title}
              </p>
            )}
            {text === "" ? (
              <p className="text-sm text-muted-foreground">
                {t("side_preview_empty")}
              </p>
            ) : (
              <p
                dir="auto"
                className="line-clamp-6 whitespace-pre-wrap break-words text-sm leading-relaxed"
              >
                {text}
              </p>
            )}
            {ctaKey !== undefined && (
              <span className="block w-fit rounded-full border border-info-border/50 px-4 py-1.5 text-sm font-medium text-info">
                {t(ctaKey)}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
