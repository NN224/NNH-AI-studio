import type React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

/**
 * One homepage story: a claim on one side, the proof (what customers see on
 * Google) on the other. Sides alternate so the page reads as a sequence.
 */
export function StoryRow({
  id,
  title,
  body,
  points,
  visual,
  flip = false,
  footer,
  raised = false,
}: {
  id?: string;
  title: string;
  body: string;
  points: string[];
  visual: React.ReactNode;
  flip?: boolean;
  footer?: React.ReactNode;
  /** A slightly lighter band, so consecutive sections read as separate panels. */
  raised?: boolean;
}): React.JSX.Element {
  return (
    <section
      id={id}
      className={cn(
        "relative z-10 scroll-mt-24 py-16 md:py-20",
        raised && "border-y border-ui-12/5 bg-ui-1",
      )}
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 lg:px-10 lg:grid-cols-2 lg:gap-20">
        <div className={cn("max-w-xl", flip && "lg:order-2")}>
          <h2 className="text-3xl font-semibold leading-tight text-ui-12 text-balance md:text-4xl">
            {title}
          </h2>
          <p className="mt-5 text-base leading-8 text-ui-7 md:text-lg">
            {body}
          </p>
          <ul className="mt-7 space-y-3">
            {points.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 text-sm text-ui-8 md:text-base"
              >
                <Check
                  className="mt-1 size-4 shrink-0 text-ui-6"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
          {footer}
        </div>
        <div className={cn(flip && "lg:order-1")}>{visual}</div>
      </div>
    </section>
  );
}

/** The quiet frame every story visual sits in. */
export function VisualFrame({
  children,
  caption,
}: {
  children: React.ReactNode;
  caption?: string;
}): React.JSX.Element {
  return (
    <figure>
      <Card size="compact" className="p-4 sm:p-6">
        {children}
      </Card>
      {caption !== undefined && (
        <figcaption className="mt-3 text-center text-xs text-ui-6">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export function Stars({
  count,
  size = "size-3",
}: {
  count: number;
  size?: string;
}): React.JSX.Element {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${count}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className={cn(size, i <= count ? "fill-warning-bg" : "fill-ui-4")}
          aria-hidden="true"
        >
          <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z" />
        </svg>
      ))}
    </span>
  );
}
