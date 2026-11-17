// lib/assistant/reports/catalogue.ts
// The report tasks the AI Assistant tab offers. Only kinds that work are listed: no "coming soon".
import { ClipboardCheck, FileCode2, type LucideIcon } from "lucide-react";
import type { IconChipTone } from "@/components/ui/icon-chip";
import type { ReportKind } from "./types";

interface ReportCatalogueEntry {
  kind: ReportKind;
  icon: LucideIcon;
  tone: IconChipTone;
  /** Keys in the assistant_reports namespace. */
  titleKey: "schema_title" | "audit_title";
  /** Says what the owner receives. */
  descriptionKey: "schema_card_desc" | "audit_card_desc";
}

// The audit comes first: it covers the whole profile, the schema code is one deliverable.
export const REPORT_CATALOGUE: readonly ReportCatalogueEntry[] = [
  // Same icon and tone as the Overview's audit card.
  {
    kind: "audit",
    icon: ClipboardCheck,
    tone: "info",
    titleKey: "audit_title",
    descriptionKey: "audit_card_desc",
  },
  // Built from the profile, so profile green.
  {
    kind: "schema",
    icon: FileCode2,
    tone: "success",
    titleKey: "schema_title",
    descriptionKey: "schema_card_desc",
  },
];

export function catalogueEntry(
  kind: ReportKind,
): ReportCatalogueEntry | undefined {
  return REPORT_CATALOGUE.find((entry) => entry.kind === kind);
}
