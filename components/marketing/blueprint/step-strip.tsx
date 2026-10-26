import type React from "react";
import { Check } from "lucide-react";

type Step = {
  n: string;
  title: string;
  body: string;
  /** Small mock of the result of the step. */ inset: string;
};

/** Numbered steps in one bordered strip, each with a dashed result inset. */
export function StepStrip({ steps }: { steps: Step[] }): React.ReactElement {
  return (
    <ol className="grid grid-cols-1 rounded-md border border-border md:grid-cols-3">
      {steps.map((step) => (
        <li
          key={step.n}
          className="flex flex-col gap-3 border-border p-6 lg:p-8 [&:not(:first-child)]:border-t md:[&:not(:first-child)]:border-t-0 md:[&:not(:first-child)]:border-s"
        >
          <p className="text-sm tabular-nums tracking-widest text-primary">
            {step.n}
          </p>
          <h3 className="text-2xl font-semibold text-foreground">
            {step.title}
          </h3>
          <p className="leading-relaxed text-muted-foreground">{step.body}</p>
          <p className="mt-auto flex items-center gap-2 rounded-sm border border-dashed border-border bg-background px-3 py-2 text-sm text-foreground">
            <Check
              className="size-4 shrink-0 text-success"
              aria-hidden="true"
            />
            <span dir="auto">{step.inset}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}
