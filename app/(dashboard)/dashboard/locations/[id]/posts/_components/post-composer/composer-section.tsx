import type React from "react";

interface ComposerSectionProps {
  title: string;
  /** The first section has no divider above it. */
  first?: boolean;
  children: React.ReactNode;
}

/** A labelled part of the composer, separated from the one above by a hairline. */
export function ComposerSection({
  title,
  first = false,
  children,
}: ComposerSectionProps): React.JSX.Element {
  return (
    <section
      className={
        first ? "space-y-3" : "space-y-3 border-t border-border/60 pt-5"
      }
    >
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}
