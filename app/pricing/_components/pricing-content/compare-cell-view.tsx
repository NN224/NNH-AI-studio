"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CompareCell } from "./pricing-content-shared";

export function CompareCellView({
  cell,
  accent,
}: {
  cell: CompareCell;
  accent: boolean;
}): React.ReactElement {
  if (cell === true) {
    return <Check className="w-4 h-4 mx-auto text-success" />;
  }
  if (cell === false) {
    return <X className="w-4 h-4 mx-auto text-muted-foreground" />;
  }
  return <span className={cn("text-sm", accent && "font-medium")}>{cell}</span>;
}
