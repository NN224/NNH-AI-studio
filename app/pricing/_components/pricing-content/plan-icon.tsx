"use client";

import { cn } from "@/lib/utils";

export function PlanIcon({
  icon: Icon,
  accent,
}: {
  icon: React.ElementType;
  accent: boolean;
}): React.ReactElement {
  return (
    <div
      className={cn(
        "w-12 h-12 rounded-xl flex items-center justify-center mb-4",
        accent
          ? "bg-primary/20 text-primary"
          : "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="w-6 h-6" />
    </div>
  );
}
