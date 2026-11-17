// lib/assistant/reports/catalogue.ts
// The report tasks the AI Assistant tab offers. Only kinds that work are listed: no "coming soon".
import {
  CalendarDays,
  ClipboardCheck,
  FileCode2,
  MessageSquareText,
  Search,
  Tags,
  type LucideIcon,
} from "lucide-react";
import type { IconChipTone } from "@/components/ui/icon-chip";
import type { ReportKind } from "./types";

interface ReportCatalogueEntry {
  kind: ReportKind;
  icon: LucideIcon;
  tone: IconChipTone;
  /** Keys in the assistant_reports namespace. */
  titleKey:
    | "schema_title"
    | "audit_title"
    | "review_analysis_title"
    | "posting_plan_title"
    | "search_terms_title"
    | "categories_title";
  /** Says what the owner receives. */
  descriptionKey:
    | "schema_card_desc"
    | "audit_card_desc"
    | "review_analysis_card_desc"
    | "posting_plan_card_desc"
    | "search_terms_card_desc"
    | "categories_card_desc";
  /** Calls a model, so it counts against aiReportsPerMonth. */
  usesAi?: true;
  /** What the card says while the report is being made; "creating" when absent. */
  pendingKey?: "review_analysis_pending" | "posting_plan_pending";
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
  // Reads the reviews, so reviews amber.
  {
    kind: "review_analysis",
    icon: MessageSquareText,
    tone: "warning",
    titleKey: "review_analysis_title",
    descriptionKey: "review_analysis_card_desc",
    usesAi: true,
    pendingKey: "review_analysis_pending",
  },
  // Categories are profile data, so profile green. Placed so no two cards of one colour touch
  // in the two-column grid or the one-column list.
  {
    kind: "categories",
    icon: Tags,
    tone: "success",
    titleKey: "categories_title",
    descriptionKey: "categories_card_desc",
  },
  // Writes posts; brand orange keeps it apart from the blue, amber and green cards.
  {
    kind: "posting_plan",
    icon: CalendarDays,
    tone: "brand",
    titleKey: "posting_plan_title",
    descriptionKey: "posting_plan_card_desc",
    usesAi: true,
    pendingKey: "posting_plan_pending",
  },
  // Google's Performance data, so performance blue (the Performance tab's keywords icon).
  {
    kind: "search_terms",
    icon: Search,
    tone: "info",
    titleKey: "search_terms_title",
    descriptionKey: "search_terms_card_desc",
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
