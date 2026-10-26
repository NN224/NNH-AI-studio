import type React from "react";

/** Solid orange tag with a thin cursor bar after it. */
export function Eyebrow({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <p className="flex items-center gap-1.5">
      <span className="rounded-sm bg-primary px-2.5 py-1 text-xs font-medium tracking-wide text-primary-foreground">
        {children}
      </span>
      <span aria-hidden="true" className="h-5 w-0.5 bg-primary" />
    </p>
  );
}
