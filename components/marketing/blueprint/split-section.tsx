import type React from "react";
import { Eyebrow } from "@/components/marketing/blueprint/eyebrow";
import { Headline } from "@/components/marketing/blueprint/headline";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";

type SplitSectionProps = {
  id?: string;
  index: string;
  eyebrow: string;
  before?: string;
  accent: string;
  children: React.ReactNode;
};

/** Title on one side, content on the other (stacked on mobile); the same layout as the homepage FAQ. */
export function SplitSection({
  id,
  index,
  eyebrow,
  before,
  accent,
  children,
}: SplitSectionProps): React.ReactElement {
  return (
    <SectionFrame
      index={index}
      id={id}
      className="grid grid-cols-1 gap-10 py-16 lg:grid-cols-12 lg:py-24"
    >
      <div className="flex flex-col items-start gap-6 lg:col-span-5">
        <Eyebrow>{eyebrow}</Eyebrow>
        <Headline
          before={before}
          accent={accent}
          className="lg:text-4xl xl:text-5xl"
        />
      </div>
      <div className="lg:col-span-7">{children}</div>
    </SectionFrame>
  );
}
