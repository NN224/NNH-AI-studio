import type React from "react";
import type { LucideIcon } from "lucide-react";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";

interface ComposerSectionProps {
  title: string;
  icon: LucideIcon;
  tone: IconChipTone;
  /** The first section has no divider above it. */
  first?: boolean;
  children: React.ReactNode;
}

/** A labelled part of the composer, separated from the one above by a hairline. */
export function ComposerSection({
  title,
  icon,
  tone,
  first = false,
  children,
}: ComposerSectionProps): React.JSX.Element {
  return (
    <section
      className={
        first ? "space-y-4" : "space-y-4 border-t border-border/60 pt-7"
      }
    >
      <h2 className="flex items-center gap-3 text-lg font-semibold">
        <IconChip icon={icon} tone={tone} />
        {title}
      </h2>
      {children}
    </section>
  );
}
