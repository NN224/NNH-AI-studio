"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PendingSuggestionItem } from "@/app/data/posts";
import { isProxiedImageHost } from "@/lib/images/proxied-image-host";

interface ReadyToPublishCardProps {
  suggestion: PendingSuggestionItem;
  imageUrl: string | null;
  onUse: (suggestion: PendingSuggestionItem) => void;
}

/** The weekly brief's suggested post, one click from the composer. */
export function ReadyToPublishCard({
  suggestion,
  imageUrl,
  onUse,
}: ReadyToPublishCardProps): React.JSX.Element {
  const t = useTranslations("posts_tab");

  return (
    <Card size="compact" className="gap-3 sm:flex-row sm:items-start sm:gap-4">
      {imageUrl && (
        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-border/60 sm:w-40">
          <Image
            unoptimized={!isProxiedImageHost(imageUrl)}
            src={imageUrl}
            alt={t("image_alt")}
            fill
            sizes="(max-width: 640px) 100vw, 160px"
            className="object-cover"
          />
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-2">
        <h2 className="text-sm font-semibold">{t("ready_title")}</h2>
        <p className="line-clamp-3 text-sm text-muted-foreground">
          {suggestion.content}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onUse(suggestion)}
        >
          {t("ready_use")}
        </Button>
      </div>
    </Card>
  );
}
