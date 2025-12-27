"use client";

import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

interface BetaBannerProps {
  className?: string;
}

export function BetaBanner({ className }: BetaBannerProps) {
  return (
    <div
      className={cn(
        "fixed top-0 left-0 right-0 z-50 flex h-8 items-center justify-center",
        "bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-orange-500/10",
        "border-b border-orange-500/20 backdrop-blur-md",
        "px-4 text-center text-xs font-medium text-orange-500",
        "animate-in fade-in duration-500",
        className
      )}
    >
      <div className="flex items-center gap-2">
        <Zap className="h-3.5 w-3.5" />
        <span>🚀 NNH AI Studio Beta (v0.9.0) - Data may be reset periodically.</span>
      </div>
    </div>
  );
}

