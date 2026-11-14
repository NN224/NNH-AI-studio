"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { Check, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setListingStatusAction } from "@/app/actions/listings";
import { useServerAction } from "@/hooks/use-server-action";
import { sanitizeUrl } from "@/lib/utils";
import {
  normalizeListingUrl,
  type ListingPlatform,
} from "@/lib/listings/platforms";

interface ListingRowProps {
  locationId: string;
  platform: ListingPlatform;
  isDone: boolean;
  savedUrl: string | null;
  /** The first platform still to do: its open button is the page's one primary call. */
  isNext: boolean;
}

export function ListingRow({
  locationId,
  platform,
  isDone,
  savedUrl,
  isNext,
}: ListingRowProps): React.JSX.Element {
  const t = useTranslations("listings");
  const inputId = useId();
  const [editingLink, setEditingLink] = useState(false);
  const [url, setUrl] = useState(savedUrl ?? "");
  const [urlError, setUrlError] = useState<string | null>(null);
  const { execute, isPending } = useServerAction(setListingStatusAction, {
    successMessage: (data) => t(data.done ? "saved_done" : "saved_not_yet"),
    errorMessage: t("save_failed"),
  });
  const savedHref = sanitizeUrl(savedUrl);

  const setDone = (done: boolean): void => {
    void execute({ locationId, platform: platform.id, done });
  };
  const saveLink = async (): Promise<void> => {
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
    if (result.success) setEditingLink(false);
  };

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-card"
        >
          <Image
            src={platform.logo}
            alt=""
            width={40}
            height={40}
            unoptimized
            className={platform.logoFillsTile ? "size-10" : "size-5"}
          />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-semibold text-foreground">
            {platform.name}
            {isDone && (
              <>
                <Check
                  className="ms-1.5 inline size-4 text-success"
                  aria-hidden="true"
                />
                <span className="sr-only"> · {t("status_done")}</span>
              </>
            )}
          </p>
          <p className="text-sm text-muted-foreground">
            {t(`why.${platform.whyKey}`)}
          </p>

          {isDone && !editingLink && savedHref !== null && (
            <a
              href={savedHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 text-sm text-foreground underline underline-offset-4"
            >
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              <bdi dir="ltr" className="truncate">
                {savedHref}
              </bdi>
            </a>
          )}

          {isDone && editingLink && (
            <div className="space-y-1.5 pt-1">
              <div className="flex gap-2">
                <Input
                  id={inputId}
                  type="url"
                  dir="ltr"
                  inputMode="url"
                  aria-label={t("url_label")}
                  placeholder={t("url_placeholder")}
                  value={url}
                  disabled={isPending}
                  aria-invalid={urlError !== null}
                  aria-describedby={
                    urlError !== null ? `${inputId}-error` : undefined
                  }
                  onChange={(e) => setUrl(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={() => void saveLink()}
                >
                  {t("save_link")}
                </Button>
              </div>
              {urlError !== null && (
                <p id={`${inputId}-error`} className="text-xs text-destructive">
                  {urlError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 ps-13 sm:ps-0">
        {isDone ? (
          <>
            {!editingLink && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isPending}
                onClick={() => setEditingLink(true)}
              >
                {t(savedHref === null ? "add_link" : "edit_link")}
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isPending}
              onClick={() => setDone(false)}
            >
              {t("mark_not_yet")}
            </Button>
          </>
        ) : (
          <>
            <Button variant={isNext ? "default" : "outline"} size="sm" asChild>
              <a href={platform.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden="true" />
                {t(platform.isGuide ? "open_setup_guide" : "open_add_page")}
              </a>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => setDone(true)}
            >
              <Check aria-hidden="true" />
              {t("mark_done")}
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
