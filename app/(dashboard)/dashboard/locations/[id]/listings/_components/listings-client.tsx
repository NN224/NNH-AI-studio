"use client";

import { useTranslations } from "next-intl";
import { Accordion } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { LocationListingItem } from "@/app/data/listings";
import type { ListingDetail } from "@/lib/listings/details";
import {
  listingProgress,
  type ListingPlatform,
} from "@/lib/listings/platforms";
import { ListingRow } from "./listing-row";

interface ListingsClientProps {
  locationId: string;
  platforms: readonly ListingPlatform[];
  details: ListingDetail[];
  listings: LocationListingItem[];
}

export function ListingsClient({
  locationId,
  platforms,
  details,
  listings,
}: ListingsClientProps): React.JSX.Element {
  const t = useTranslations("listings");
  const urlByPlatform = new Map(
    listings.map((l) => [l.platform, l.listingUrl]),
  );
  const { done, total } = listingProgress(platforms, [...urlByPlatform.keys()]);
  const firstOpen = platforms.find((p) => !urlByPlatform.has(p.id))?.id;
  const progressText = t("progress", { done, total });

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-foreground">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-foreground">
            {progressText}
          </p>
          <Progress
            value={total === 0 ? 0 : (done / total) * 100}
            aria-label={progressText}
            // The kit bar fills from the left; mirror it so Arabic fills from the right.
            className="rtl:-scale-x-100"
          />
        </div>
      </header>

      <Card size="compact" className="py-0">
        <Accordion type="single" collapsible defaultValue={firstOpen}>
          {platforms.map((platform) => (
            <ListingRow
              key={platform.id}
              locationId={locationId}
              platform={platform}
              details={details}
              isDone={urlByPlatform.has(platform.id)}
              savedUrl={urlByPlatform.get(platform.id) ?? null}
            />
          ))}
        </Accordion>
      </Card>
    </div>
  );
}
