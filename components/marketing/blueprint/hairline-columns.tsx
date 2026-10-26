import type React from "react";
import { cn } from "@/lib/utils";

// Static class strings so Tailwind sees them. Divider = border-s on non-first items, never divide-x.
const COLS = { 2: "md:grid-cols-2", 3: "md:grid-cols-3" } as const;
const ITEM =
  "flex flex-col gap-3 border-border py-8 md:py-2 md:px-8 md:first:ps-0 md:last:pe-0 [&:not(:first-child)]:border-t md:[&:not(:first-child)]:border-t-0 md:[&:not(:first-child)]:border-s";

type HairlineColumnsProps = {
  columns?: 2 | 3;
  items: React.ReactNode[];
  /** Hairlines above and below the row (pricing-style). */
  framed?: boolean;
  className?: string;
};

/** Columns separated by a hairline on the inline-start side (correct in RTL and LTR). */
export function HairlineColumns({
  columns = 3,
  items,
  framed = false,
  className,
}: HairlineColumnsProps): React.ReactElement {
  return (
    <ul
      className={cn(
        "grid grid-cols-1",
        COLS[columns],
        framed && "border-y border-border md:py-8",
        className,
      )}
    >
      {items.map((item, i) => (
        <li key={i} className={ITEM}>
          {item}
        </li>
      ))}
    </ul>
  );
}
