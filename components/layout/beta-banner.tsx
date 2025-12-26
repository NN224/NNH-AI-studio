"use client";

import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface BetaBannerProps {
  className?: string;
}

export function BetaBanner({ className }: BetaBannerProps) {
  return (
    <div
      className={cn(
        "fixed top-0 left-0 right-0 z-50 flex h-8 items-center justify-center border-b border-yellow-500/20 bg-gradient-to-r from-yellow-500/10 via-yellow-500/5 to-yellow-500/10 px-4 text-center text-xs font-medium text-yellow-600 dark:text-yellow-400",
        className
      )}
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>Beta Version - This is a preview release. Some features may be incomplete.</span>
      </div>
    </div>
  );
}

