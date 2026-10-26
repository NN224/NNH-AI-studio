import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import type { LocationPostDisplayItem } from "@/app/data/posts";
import { CTA_LABEL_KEYS, isPostCtaType } from "@/lib/posts/post-cta";

interface PostCtaBadgeProps {
  cta: NonNullable<LocationPostDisplayItem["callToAction"]>;
}

/** The action button a published post carries, with its link when it has one. */
export function PostCtaBadge({ cta }: PostCtaBadgeProps): React.JSX.Element {
  const t = useTranslations("posts_tab");

  return (
    <div className="pt-1">
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border/50 bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground">
        <span>{t("button_label_prefix")}</span>
        <span className="font-medium text-foreground">
          {isPostCtaType(cta.actionType)
            ? t(CTA_LABEL_KEYS[cta.actionType])
            : cta.actionType}
        </span>
        {cta.url && (
          <a
            href={cta.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("button_url_label")}
            className="text-brand hover:underline flex items-center gap-0.5 ms-1"
          >
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </span>
    </div>
  );
}
