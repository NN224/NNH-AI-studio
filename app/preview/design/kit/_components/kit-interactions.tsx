"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const COUNT_UP_MS = 500;

/** Counts from 0 to `value` on mount; shows the final value at once under reduced motion. */
export function CountUp({ value }: { value: number }): React.ReactElement {
  const [shown, setShown] = React.useState(value);

  React.useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number): void => {
      const progress = Math.min((now - start) / COUNT_UP_MS, 1);
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    setShown(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{shown.toLocaleString("en-US")}</>;
}

/** Reply turns into a "Sent" state in place, without leaving the card. */
export function ReplyButton(): React.ReactElement {
  const [sent, setSent] = React.useState(false);
  return (
    <Button variant="outline" size="sm" disabled={sent} onClick={() => setSent(true)} aria-live="polite">
      {sent ? (
        <>
          Sent <Check />
        </>
      ) : (
        "Reply"
      )}
    </Button>
  );
}
