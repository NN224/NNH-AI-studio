"use client";

import { useState } from "react";
import type React from "react";
import { Button } from "@/components/ui/button";
import { ScaledFrame } from "./scaled-frame";
import {
  CANDIDATES,
  THEMES,
  getScreens,
  themedUrl,
  type ThemeId,
} from "./preview-options";

type ViewMode = "compare" | ThemeId;

/** Owner tool: the same real page in each candidate theme, side by side or one at a time. */
export function ThemePreview({
  locationId,
}: {
  locationId: string | null;
}): React.ReactElement {
  const screens = getScreens(locationId);
  const [screenId, setScreenId] = useState(screens[0].id);
  const [view, setView] = useState<ViewMode>("compare");
  const screen = screens.find((s) => s.id === screenId) ?? screens[0];

  return (
    <main dir="ltr" className="min-h-screen bg-background px-6 py-6 text-foreground">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Theme preview</h1>
          <p className="text-sm text-muted-foreground">
            Real pages with each candidate theme. Pick a screen, compare, then open one full size.
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="View">
          <Button variant="outline" size="sm" aria-pressed={view === "compare"} onClick={() => setView("compare")}>
            Compare candidates
          </Button>
          {THEMES.map((t) => (
            <Button key={t.id} variant="outline" size="sm" aria-pressed={view === t.id} onClick={() => setView(t.id)}>
              {t.name}
            </Button>
          ))}
        </div>
      </header>

      <nav className="mb-6 flex flex-wrap gap-2" aria-label="Screen">
        {screens.map((s) => (
          <Button key={s.id} variant="outline" size="xs" aria-pressed={s.id === screenId} onClick={() => setScreenId(s.id)}>
            {s.name}
          </Button>
        ))}
        {!locationId && (
          <span className="self-center text-xs text-muted-foreground">
            Connect a location to preview the dashboard tabs.
          </span>
        )}
      </nav>

      {view === "compare" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {CANDIDATES.map((t) => (
            <section key={t.id} aria-label={t.name}>
              <h2 className="text-base font-semibold">{t.name}</h2>
              <p className="mb-3 text-sm text-muted-foreground">{t.summary}</p>
              <ScaledFrame key={`${t.id}-${screen.path}`} src={themedUrl(screen.path, t.id)} title={`${screen.name} in ${t.name}`} height={2400} />
            </section>
          ))}
        </div>
      ) : (
        <section aria-label={view}>
          <p className="mb-3 text-sm text-muted-foreground">
            {THEMES.find((t) => t.id === view)?.summary}{" "}
            <a className="underline" href={themedUrl(screen.path, view)} target="_blank" rel="noreferrer">
              Open in a new tab
            </a>
          </p>
          <iframe
            key={`${view}-${screen.path}`}
            src={themedUrl(screen.path, view)}
            title={`${screen.name} in ${view}`}
            className="h-[calc(100vh-12rem)] w-full rounded-lg border border-border bg-background"
          />
        </section>
      )}
    </main>
  );
}
