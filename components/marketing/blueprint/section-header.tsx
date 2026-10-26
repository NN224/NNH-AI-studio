import type React from "react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./eyebrow";
import { Headline } from "./headline";

type SectionHeaderProps = {
  eyebrow: string;
  before?: string;
  accent: string;
  after?: string;
  className?: string;
};

/** Eyebrow chip above a headline: the opening of every section. */
export function SectionHeader({
  eyebrow,
  before,
  accent,
  after,
  className,
}: SectionHeaderProps): React.ReactElement {
  return (
    <div className={cn("flex flex-col items-start gap-6", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <Headline
        before={before}
        accent={accent}
        after={after}
        className="max-w-4xl"
      />
    </div>
  );
}
