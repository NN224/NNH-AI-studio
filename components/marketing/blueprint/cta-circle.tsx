import type React from "react";
import { SectionFrame } from "./section-frame";
import { SectionHeader } from "./section-header";

type CtaCircleProps = {
  index?: string;
  eyebrow: string;
  before?: string;
  accent: string;
  body: string;
  /** The buttons; only one should be primary. */
  children: React.ReactNode;
};

/** Closing call to action centred inside a faint circle. */
export function CtaCircle({
  index,
  eyebrow,
  before,
  accent,
  body,
  children,
}: CtaCircleProps): React.ReactElement {
  return (
    <SectionFrame
      index={index}
      className="relative flex justify-center overflow-hidden py-20 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute start-1/2 top-1/2 size-[640px] -translate-y-1/2 rounded-full border border-border ltr:-translate-x-1/2 rtl:translate-x-1/2"
      />
      <div className="relative flex flex-col items-center gap-6 text-center">
        <SectionHeader
          eyebrow={eyebrow}
          before={before}
          accent={accent}
          className="items-center"
        />
        <p className="max-w-md text-lg leading-relaxed text-muted-foreground">
          {body}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {children}
        </div>
      </div>
    </SectionFrame>
  );
}
