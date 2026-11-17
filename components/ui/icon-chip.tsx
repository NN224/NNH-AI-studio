import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** What the icon stands for decides its colour; the colours are the status and brand tokens. */
export type IconChipTone = "brand" | "info" | "success" | "warning" | "danger";

const TONES: Record<IconChipTone, string> = {
  brand: "bg-primary/10 text-brand",
  info: "bg-info-bg/10 text-info",
  success: "bg-success-bg/10 text-success",
  warning: "bg-warning-bg/15 text-warning",
  danger: "bg-danger-bg/10 text-danger",
};

interface IconChipProps {
  icon: LucideIcon;
  tone?: IconChipTone;
  size?: "sm" | "md";
  className?: string;
}

/** An icon on a tinted tile: the coloured anchor of a card header or a metric. */
export function IconChip({
  icon: Icon,
  tone = "brand",
  size = "md",
  className,
}: IconChipProps): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg",
        size === "sm" ? "size-7" : "size-9",
        TONES[tone],
        className,
      )}
    >
      <Icon className={size === "sm" ? "size-4" : "size-5"} />
    </span>
  );
}
