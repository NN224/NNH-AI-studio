"use client";

import { cn } from "@/lib/utils";

interface BetaBannerProps {
  className?: string;
}

// Beta Badge - Small inline badge instead of full banner
export function BetaBadge({ className }: BetaBannerProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full",
        "bg-orange-500/10 border border-orange-500/20",
        "text-[10px] font-medium text-orange-500",
        className
      )}
    >
      <span>🚀</span>
      <span>Beta v0.9.0</span>
    </span>
  );
}

// Keep BetaBanner for backward compatibility but make it invisible
export function BetaBanner({ className: _className }: BetaBannerProps) {
  return null;
}

