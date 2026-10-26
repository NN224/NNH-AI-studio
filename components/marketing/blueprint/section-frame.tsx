import type React from "react";
import { cn } from "@/lib/utils";

// Faint square grid: lines at 4% of the text colour, 64px cells.
const GRID =
  "[background-image:linear-gradient(rgb(var(--foreground)/0.04)_1px,transparent_1px),linear-gradient(90deg,rgb(var(--foreground)/0.04)_1px,transparent_1px)] [background-size:64px_64px]";

// The four ticks are symmetric, so physical left/right is the same in RTL and LTR.
const TICKS = [
  "top-0 left-0 -translate-x-1/2 -translate-y-1/2",
  "top-0 right-0 translate-x-1/2 -translate-y-1/2",
  "bottom-0 left-0 -translate-x-1/2 translate-y-1/2",
  "bottom-0 right-0 translate-x-1/2 translate-y-1/2",
];

type SectionFrameProps = {
  /** Muted index shown in the margin beside the top of the section (western digits); omit for none. */
  index?: string;
  id?: string;
  /** Faint grid behind hero-like areas. */
  grid?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** One blueprint section: dashed line across the page, dashed rails and orange corner ticks on lg. */
export function SectionFrame({
  index,
  id,
  grid = false,
  className,
  children,
}: SectionFrameProps): React.ReactElement {
  return (
    <section id={id} className="relative border-b border-dashed border-border">
      {grid ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_60%,transparent)]",
            GRID,
          )}
        />
      ) : null}
      <div
        className={cn(
          "relative mx-auto w-full max-w-7xl px-6 lg:border-x lg:border-dashed lg:border-border lg:px-12",
          className,
        )}
      >
        {index !== undefined ? (
          <span
            aria-hidden="true"
            className="absolute start-4 top-4 hidden text-xs tabular-nums tracking-widest text-muted-foreground lg:block"
          >
            {index}
          </span>
        ) : null}
        {TICKS.map((pos) => (
          <span
            key={pos}
            aria-hidden="true"
            className={cn(
              "absolute hidden size-1.5 rounded-full bg-primary lg:block",
              pos,
            )}
          />
        ))}
        {children}
      </div>
    </section>
  );
}
