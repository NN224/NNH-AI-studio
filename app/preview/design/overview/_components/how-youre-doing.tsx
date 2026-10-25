import type React from "react";
import { Card } from "@/components/ui/card";
import { STATS } from "./sample-data";

export function HowYoureDoing(): React.ReactElement {
  return (
    <Card size="compact" className="gap-4 p-5">
      <p className="text-xs font-semibold text-muted-foreground">
        How you&apos;re doing · last 7 days
      </p>
      <ul className="divide-y divide-border/60">
        {STATS.map((s) => {
          const up = s.change > 0;
          return (
            <li key={s.label} className="space-y-1 py-3 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm">{s.label}</span>
                <span className="flex items-baseline gap-2">
                  <span className="text-lg font-semibold tabular-nums">
                    {s.value}
                  </span>
                  <span
                    className={`text-xs font-medium tabular-nums ${up ? "text-success" : "text-danger"}`}
                  >
                    {up ? "+" : "−"}
                    {Math.abs(s.change)}%
                  </span>
                </span>
              </div>
              {s.reason ? (
                <p className="text-xs text-muted-foreground">
                  {s.reason}.{" "}
                  <a
                    href="#"
                    className="font-medium text-brand underline-offset-2 hover:underline"
                  >
                    {s.action}
                  </a>
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
