"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import type { LucideIcon } from "lucide-react";

export function StatCardPlaceholder({
  icon,
  tone,
  label,
  explanation,
  hint,
}: {
  icon: LucideIcon;
  tone: IconChipTone;
  label: string;
  explanation: string;
  hint: string;
}): React.JSX.Element {
  return (
    <Card>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between mb-3">
          <IconChip icon={icon} tone={tone} />
          <Badge variant="outline" className="text-caption px-1.5 py-0.5">
            {hint}
          </Badge>
        </div>
        <div className="text-xl sm:text-2xl font-bold tabular-nums mb-1">—</div>
        <div className="text-sm font-medium text-muted-foreground truncate">
          {label}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 leading-snug line-clamp-2">
          {explanation}
        </p>
      </CardContent>
    </Card>
  );
}
