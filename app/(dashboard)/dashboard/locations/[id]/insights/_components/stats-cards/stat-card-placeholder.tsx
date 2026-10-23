"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function StatCardPlaceholder({
  icon: Icon,
  label,
  explanation,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  explanation: string;
  hint: string;
}): React.JSX.Element {
  return (
    <Card className="relative overflow-hidden border-dashed border-border bg-ui-12/5">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2 rounded-lg bg-ui-12/5">
            <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
          </div>
          <Badge variant="outline" className="text-caption px-1.5 py-0.5">
            {hint}
          </Badge>
        </div>
        <div className="text-xl sm:text-2xl font-bold mb-1">—</div>
        <div className="text-sm font-medium text-muted-foreground truncate">
          {label}
        </div>
        <p className="text-xs text-muted-foreground/75 mt-0.5 leading-snug line-clamp-2">
          {explanation}
        </p>
      </CardContent>
    </Card>
  );
}
