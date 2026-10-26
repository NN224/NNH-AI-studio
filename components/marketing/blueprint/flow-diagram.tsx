import type React from "react";
import { ArrowDown, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

type FlowBox = { title: string; body: string; highlight?: boolean };

function Box({ title, body, highlight = false }: FlowBox): React.ReactElement {
  return (
    <div
      className={cn(
        "flex-1 rounded-md border p-6",
        highlight ? "border-primary bg-primary/5" : "border-border bg-card",
      )}
    >
      <h3 className="mb-1 text-lg font-semibold text-foreground">{title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}

// Down on mobile; on lg a dashed line whose head points to the next box (left in RTL, flipped in LTR).
function Arrow(): React.ReactElement {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center py-2 text-primary lg:w-20 lg:py-0"
    >
      <ArrowDown className="size-5 lg:hidden" />
      <span className="hidden w-full items-center lg:flex">
        <span className="h-0 flex-1 border-t border-dashed border-primary" />
        <ArrowLeft className="size-4 shrink-0 ltr:-scale-x-100" />
      </span>
    </div>
  );
}

/** Boxes joined by dashed arrows, reading in the page direction. */
export function FlowDiagram({
  boxes,
}: {
  boxes: FlowBox[];
}): React.ReactElement {
  return (
    <div className="flex flex-col lg:flex-row lg:items-stretch">
      {boxes.map((box, i) => (
        <div key={box.title} className="contents">
          {i > 0 ? <Arrow /> : null}
          <Box {...box} />
        </div>
      ))}
    </div>
  );
}
