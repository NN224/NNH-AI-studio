"use client";

import type React from "react";
import { ArrowDown, ExternalLink, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { LocationDetail } from "@/app/data/locations";
import { getOpenStatus } from "../../../_components/command-center-card/helpers";

interface OverviewHeaderProps {
  location: LocationDetail;
  needsCount: number;
  profileScore: number | null;
  mapsUri: string | null;
}

function ScoreRing({ value }: { value: number }): React.JSX.Element {
  const t = useTranslations("overview_layout");
  return (
    <div
      role="img"
      aria-label={t("score_aria", { value })}
      className="grid size-14 shrink-0 place-items-center rounded-full"
      style={{
        background: `conic-gradient(var(--brand-500) ${value * 3.6}deg, var(--color-ui-3) 0)`,
      }}
    >
      <span className="grid size-11 place-items-center rounded-full bg-card text-sm font-semibold tabular-nums">
        {value}%
      </span>
    </div>
  );
}

export function OverviewHeader({
  location,
  needsCount,
  profileScore,
  mapsUri,
}: OverviewHeaderProps): React.JSX.Element {
  const t = useTranslations("overview_layout");
  const tHours = useTranslations("commandCenter");
  const locale = useLocale();
  const rating = parseFloat(location.averageRating ?? "");
  const openStatus = getOpenStatus(
    location.regularHours,
    location.specialHours,
    locale,
    tHours,
  );
  const address =
    location.address?.addressLines?.[0] ?? location.address?.locality ?? null;

  return (
    <Card
      size="compact"
      className="gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0 space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          {location.locationName}
        </h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {rating > 0 ? (
            <span
              className="flex items-center gap-1 font-medium"
              aria-label={t("rating_aria", { rating: rating.toFixed(1) })}
            >
              <Star
                className="size-4 fill-current text-brand"
                aria-hidden="true"
              />
              <span className="tabular-nums">{rating.toFixed(1)}</span>
            </span>
          ) : null}
          <span className="text-muted-foreground tabular-nums">
            {t("reviews_count", { count: location.totalReviewCount ?? 0 })}
          </span>
          {openStatus !== null ? (
            <span
              className={
                openStatus.isOpen
                  ? "font-medium text-success"
                  : "font-medium text-muted-foreground"
              }
            >
              {openStatus.text}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {address !== null ? (
            <p className="text-sm text-muted-foreground">{address}</p>
          ) : null}
          {mapsUri !== null ? (
            <Button asChild variant="outline" size="xs" className="gap-1.5">
              <a href={mapsUri} target="_blank" rel="noopener noreferrer">
                {t("view_on_maps")}
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </Button>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {needsCount > 0 ? (
          <a
            href="#needs-you"
            className="flex items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
          >
            {t("needs_count", { count: needsCount })}
            <ArrowDown className="size-4" aria-hidden="true" />
          </a>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("needs_count", { count: needsCount })}
          </p>
        )}
        {profileScore !== null ? (
          <div className="flex items-center gap-3">
            <ScoreRing value={profileScore} />
            <span className="text-xs text-muted-foreground">
              {t("profile_complete")}
            </span>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
