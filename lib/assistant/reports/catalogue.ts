// lib/assistant/reports/catalogue.ts
// The report tasks the AI Assistant tab offers. Only kinds that work are listed: no "coming soon".
import {
  CalendarDays,
  ClipboardCheck,
  FileBarChart,
  FileCode2,
  ListChecks,
  PartyPopper,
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
    | "categories_title"
    | "monthly_report_title"
    | "action_plan_title"
    | "event_schema_title";
  /** Says what the owner receives. */
  descriptionKey:
    | "schema_card_desc"
    | "audit_card_desc"
    | "review_analysis_card_desc"
    | "posting_plan_card_desc"
    | "search_terms_card_desc"
    | "categories_card_desc"
    | "monthly_report_card_desc"
    | "action_plan_card_desc"
    | "event_schema_card_desc";
  /** Calls a model, so it counts against aiReportsPerMonth. */
  usesAi?: true;
  /** What the card says while the report is being made; "creating" when absent. */
  pendingKey?:
    | "review_analysis_pending"
    | "posting_plan_pending"
    | "monthly_report_pending"
    | "action_plan_pending";
  /** The AI cost line under the card; "review_analysis_quota" when absent. */
  quotaKey?: "monthly_report_quota";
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
  // The client-ready monthly deliverable. Brand orange: beside the blue audit and above the
  // green categories in the two-column grid, away from the orange posting plan.
  {
    kind: "monthly_report",
    icon: FileBarChart,
    tone: "brand",
    titleKey: "monthly_report_title",
    descriptionKey: "monthly_report_card_desc",
    // Only the written summary calls a model; the numbers never need a credit.
    usesAi: true,
    pendingKey: "monthly_report_pending",
    quotaKey: "monthly_report_quota",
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
  // Actions to take, so brand orange (the colour of action). It sits beside the green schema
  // and under the blue search terms, touching neither orange card.
  {
    kind: "action_plan",
    icon: ListChecks,
    tone: "brand",
    titleKey: "action_plan_title",
    descriptionKey: "action_plan_card_desc",
    usesAi: true,
    pendingKey: "action_plan_pending",
  },
  // Website code like the schema card, for one event post; amber keeps it off the green card
  // above it.
  {
    kind: "event_schema",
    icon: PartyPopper,
    tone: "warning",
    titleKey: "event_schema_title",
    descriptionKey: "event_schema_card_desc",
  },
];

export function catalogueEntry(
  kind: ReportKind,
): ReportCatalogueEntry | undefined {
  return REPORT_CATALOGUE.find((entry) => entry.kind === kind);
}
