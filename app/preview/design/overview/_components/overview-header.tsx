import type React from "react";
import { Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { VENUE } from "./sample-data";

function ScoreRing({ value }: { value: number }): React.ReactElement {
  return (
    <div
      role="img"
      aria-label={`Profile ${value}% complete`}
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

export function OverviewHeader(): React.ReactElement {
  return (
    <Card
      size="compact"
      className="gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{VENUE.name}</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span
            className="flex items-center gap-1 font-medium"
            aria-label={`Rated ${VENUE.rating} out of 5`}
          >
            <Star
              className="size-4 fill-current text-brand"
              aria-hidden="true"
            />
            <span className="tabular-nums">{VENUE.rating}</span>
          </span>
          <span className="text-muted-foreground tabular-nums">
            {VENUE.reviews} reviews
          </span>
          <span className="font-medium text-success">Open now</span>
        </div>
        <p className="text-sm text-muted-foreground">{VENUE.address}</p>
      </div>
      <div className="flex items-center gap-4">
        <div className="sm:text-end">
          <p className="text-sm font-medium">
            {VENUE.needsCount} things need you today
          </p>
          <p className="text-xs text-muted-foreground">Profile complete</p>
        </div>
        <ScoreRing value={VENUE.profileScore} />
      </div>
    </Card>
  );
}
