"use client";

import { useId, useState } from "react";
import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setListingStatusAction } from "@/app/actions/listings";
import { useServerAction } from "@/hooks/use-server-action";
import { sanitizeUrl } from "@/lib/utils";
import type { ListingDetail } from "@/lib/listings/details";
import {
  normalizeListingUrl,
  type ListingPlatform,
} from "@/lib/listings/platforms";
import { ListingDetailsList } from "./listing-details-list";

interface ListingRowProps {
  locationId: string;
  platform: ListingPlatform;
  details: ListingDetail[];
  isDone: boolean;
  savedUrl: string | null;
}

export function ListingRow({
  locationId,
  platform,
  details,
  isDone,
  savedUrl,
}: ListingRowProps): React.JSX.Element {
  const t = useTranslations("listings");
  const inputId = useId();
  const [url, setUrl] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const { execute, isPending } = useServerAction(setListingStatusAction, {
    successMessage: (data) => t(data.done ? "saved_done" : "saved_not_yet"),
    errorMessage: t("save_failed"),
  });
  const savedHref = sanitizeUrl(savedUrl);

  const toggle = async (): Promise<void> => {
    if (isDone) {
      await execute({ locationId, platform: platform.id, done: false });
      return;
    }
    if (!normalizeListingUrl(url).ok) {
      setUrlError(t("url_invalid"));
      return;
    }
    setUrlError(null);
    const result = await execute({
      locationId,
      platform: platform.id,
      done: true,
      listingUrl: url,
    });
    if (result.success) setUrl("");
  };

  return (
    <AccordionItem value={platform.id} className="last:border-b-0">
      <AccordionTrigger className="gap-3 text-start">
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block text-sm font-semibold text-foreground">
            {platform.name}
          </span>
          <span className="block text-sm font-normal text-muted-foreground">
            {t(`why.${platform.whyKey}`)}
          </span>
        </span>
        <Badge
          variant={isDone ? "secondary" : "outline"}
          className={isDone ? "bg-success-bg/20 text-success" : undefined}
        >
          {t(isDone ? "status_done" : "status_not_yet")}
        </Badge>
      </AccordionTrigger>
      <AccordionContent className="space-y-4">
        <ListingDetailsList details={details} />

        {isDone && savedHref !== null && (
          <a
            href={savedHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1.5 text-sm text-foreground underline underline-offset-4"
          >
            <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            <bdi dir="ltr" className="truncate">
              {savedHref}
            </bdi>
          </a>
        )}

        {!isDone && (
          <div className="space-y-1.5">
            <Label htmlFor={inputId}>{t("url_label")}</Label>
            <Input
              id={inputId}
              type="url"
              dir="ltr"
              inputMode="url"
              placeholder={t("url_placeholder")}
              value={url}
              disabled={isPending}
              aria-invalid={urlError !== null}
              aria-describedby={
                urlError !== null ? `${inputId}-error` : undefined
              }
              onChange={(e) => setUrl(e.target.value)}
            />
            {urlError !== null && (
              <p id={`${inputId}-error`} className="text-xs text-destructive">
                {urlError}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" asChild>
            <a href={platform.url} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" />
              {t(platform.isGuide ? "open_setup_guide" : "open_add_page")}
            </a>
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => void toggle()}
          >
            {t(isDone ? "mark_not_yet" : "mark_done")}
          </Button>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
