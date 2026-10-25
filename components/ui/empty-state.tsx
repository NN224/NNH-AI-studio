import type React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  /** Buttons or links shown under the text. */
  actions?: React.ReactNode;
  /** Dashed outline box, for empty areas inside a page. */
  bordered?: boolean;
  className?: string;
}

/** The one "nothing here yet" screen for every list, tab and panel. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  actions,
  bordered = false,
  className,
}: EmptyStateProps): React.ReactElement {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 py-12 text-center",
        bordered &&
          "rounded-lg border border-dashed border-border/80 bg-muted/20",
        className,
      )}
    >
      <div className="mb-4 rounded-full bg-muted/80 p-4 text-muted-foreground">
        <Icon className="size-8" />
      </div>
      <h3 className="mb-1 text-lg font-semibold text-foreground">{title}</h3>
      {description && (
        <p className="mb-6 max-w-md text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {actions && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {actions}
        </div>
      )}
    </div>
  );
}
