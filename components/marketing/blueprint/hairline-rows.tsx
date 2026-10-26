import type React from "react";

type Row = { title: string; body: string };

/** Hairline rows: a short title beside its text; stacked on mobile. */
export function HairlineRows({ rows }: { rows: Row[] }): React.ReactElement {
  return (
    <ul className="border-t border-border">
      {rows.map((row) => (
        <li
          key={row.title}
          className="grid grid-cols-1 gap-2 border-b border-border py-6 md:grid-cols-12 md:gap-8"
        >
          <h3 className="text-lg font-semibold text-foreground md:col-span-4">
            {row.title}
          </h3>
          <p className="leading-relaxed text-muted-foreground md:col-span-8">
            {row.body}
          </p>
        </li>
      ))}
    </ul>
  );
}
