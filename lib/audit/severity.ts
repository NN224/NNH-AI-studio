// lib/audit/severity.ts
// How each audit severity is drawn and ranked wherever findings are listed.

import { AlertTriangle, CheckCircle2, CircleHelp, XCircle } from "lucide-react";
import type { AuditSeverity } from "@/lib/audit/signals";

/** Severity is carried by the icon, the detail colour and a screen-reader label, never a box. */
export const SEVERITY_STYLES: Record<
  AuditSeverity,
  { icon: typeof AlertTriangle; text: string }
> = {
  critical: { icon: XCircle, text: "text-danger" },
  warning: { icon: AlertTriangle, text: "text-warning" },
  ok: { icon: CheckCircle2, text: "text-success" },
  unknown: { icon: CircleHelp, text: "text-muted-foreground" },
};

/** Worst first — the ranking is the product. */
export const SEVERITY_ORDER: Record<AuditSeverity, number> = {
  critical: 0,
  warning: 1,
  unknown: 2,
  ok: 3,
};
