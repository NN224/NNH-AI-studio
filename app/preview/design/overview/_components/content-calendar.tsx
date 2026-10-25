import type React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DRAFT_DAYS, POST_DAYS, TODAY, type PostKind } from "./sample-data";

// October 2026 starts on a Thursday; weeks start Sunday.
const LEAD_BLANKS = 4;
const DAYS = 31;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const KINDS: ReadonlyArray<{ kind: PostKind; label: string; dot: string }> = [
  { kind: "post", label: "Post", dot: "bg-brand" },
  { kind: "offer", label: "Offer", dot: "bg-success" },
  { kind: "photo", label: "Photo", dot: "bg-warning" },
];

function Day({ day }: { day: number }): React.ReactElement {
  const kind = POST_DAYS[day];
  const dot = KINDS.find((k) => k.kind === kind);
  const isToday = day === TODAY;
  return (
    <li className="flex h-14 flex-col gap-1 rounded-md border border-border/40 p-1.5">
      <span
        className={`flex items-center gap-1 text-xs tabular-nums ${isToday ? "font-semibold text-brand" : "text-muted-foreground"}`}
        aria-current={isToday ? "date" : undefined}
      >
        {day}
        {dot ? (
          <span
            className={`size-1.5 rounded-full ${dot.dot}`}
            role="img"
            aria-label={dot.label}
          />
        ) : null}
      </span>
      {DRAFT_DAYS.includes(day) ? (
        <span className="w-fit rounded bg-ui-3/60 px-1.5 text-xs text-muted-foreground">
          Draft ready
        </span>
      ) : null}
    </li>
  );
}

export function ContentCalendar(): React.ReactElement {
  return (
    <Card size="compact" className="gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Content this month</h2>
          <p className="text-sm text-muted-foreground">October 2026</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Phase 2</span>
          <Button variant="outline">Plan the month</Button>
        </div>
      </div>
      <ul
        className="flex gap-4 text-xs text-muted-foreground"
        aria-label="Legend"
      >
        {KINDS.map((k) => (
          <li key={k.kind} className="flex items-center gap-1.5">
            <span
              className={`size-1.5 rounded-full ${k.dot}`}
              aria-hidden="true"
            />{" "}
            {k.label}
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <ul className="grid grid-cols-7 gap-1">
        {Array.from({ length: LEAD_BLANKS }, (_, i) => (
          <li key={`b${i}`} aria-hidden="true" />
        ))}
        {Array.from({ length: DAYS }, (_, i) => (
          <Day key={i} day={i + 1} />
        ))}
      </ul>
    </Card>
  );
}
