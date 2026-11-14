"use client";

import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { LocationListingItem } from "@/app/data/listings";
import type { ListingDetail } from "@/lib/listings/details";
import {
  listingProgress,
  type ListingPlatform,
} from "@/lib/listings/platforms";
import { ListingDetailsCard } from "./listing-details-card";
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
  const todo = platforms.filter((p) => !urlByPlatform.has(p.id));
  const finished = platforms.filter((p) => urlByPlatform.has(p.id));
  const progressText = t("progress", { done, total });

  const rows = (
    items: readonly ListingPlatform[],
    isDone: boolean,
  ): React.JSX.Element => (
    <ul className="divide-y divide-border/50">
      {items.map((platform, index) => (
        <ListingRow
          key={platform.id}
          locationId={locationId}
          platform={platform}
          isDone={isDone}
          savedUrl={urlByPlatform.get(platform.id) ?? null}
          isNext={!isDone && index === 0}
        />
      ))}
    </ul>
  );

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-foreground">
            {t("title")}
          </h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <div className="max-w-md space-y-2">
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {todo.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                {t("section_todo")}
              </h2>
              <Card className="gap-0 px-5 py-5">{rows(todo, false)}</Card>
            </section>
          ) : (
            <p className="text-sm text-muted-foreground">{t("all_done")}</p>
          )}

          {finished.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                {t("section_done")}
              </h2>
              <Card className="gap-0 px-5 py-5">{rows(finished, true)}</Card>
            </section>
          )}
        </div>

        <aside className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">
            {t("details_title")}
          </h2>
          <ListingDetailsCard details={details} />
        </aside>
      </div>
    </div>
  );
}
