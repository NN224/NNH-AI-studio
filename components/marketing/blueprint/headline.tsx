import type React from "react";
import { cn } from "@/lib/utils";

type HeadlineProps = {
  as?: "h1" | "h2";
  before?: string;
  accent: string;
  after?: string;
  /** Short phrase in muted grey, on its own line. */
  muted?: string;
  className?: string;
};

/** Huge tight headline: exactly one accent phrase in orange, optionally one muted phrase. */
export function Headline({
  as: Tag = "h2",
  before,
  accent,
  after,
  muted,
  className,
}: HeadlineProps): React.ReactElement {
  return (
    <Tag
      className={cn(
        "text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl xl:text-7xl",
        className,
      )}
    >
      {before !== undefined ? `${before} ` : null}
      <span className="text-primary">{accent}</span>
      {after !== undefined
        ? /^[.,!?،؟؛:]/.test(after)
          ? after
          : ` ${after}`
        : ""}
      {muted !== undefined ? (
        <span className="block text-muted-foreground">{muted}</span>
      ) : null}
    </Tag>
  );
}
