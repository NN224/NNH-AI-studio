// lib/assistant/reports/monthly-report-summary.ts
// The optional written part of the monthly report: the facts block the model reads, its output
// shape, and the check that every number it writes is one of the numbers it was given.
import { z } from "zod";
import type { MonthlyReportContent, MonthlyRow } from "./types";

const MONTHLY_SUMMARY_LIMITS = {
  sentences: 4,
  highlights: 3,
  nextSteps: 3,
} as const;

export const monthlySummaryModelSchema = z.object({
  summary: z.string().describe("2 to 4 short sentences"),
  highlights: z.array(z.string()).describe("Up to 3 short points"),
  nextSteps: z.array(z.string()).describe("Up to 3 short actions"),
});
export type MonthlySummaryOutput = z.infer<typeof monthlySummaryModelSchema>;
type Written = NonNullable<MonthlyReportContent["written"]>;

// Plain English names the model reads; the report's labels come from messages.
const ROW_NAMES: Record<MonthlyRow["id"], string> = {
  views: "profile views",
  views_search: "views on Google Search",
  views_maps: "views on Google Maps",
  calls: "calls",
  directions: "direction requests",
  website: "website clicks",
  bookings: "bookings",
  reviews_new: "new reviews",
  reviews_rating: "average rating of the new reviews",
  reviews_replied: "new reviews with a reply",
  // In words: digits here would let the same small numbers through the check.
  reviews_low: "new reviews with one to three stars",
  posts: "posts published",
};

function rowLine(row: MonthlyRow): string {
  const previous =
    row.previous === null ? "" : `; previous month ${row.previous}`;
  const change =
    row.changePct === null
      ? ""
      : `; change ${row.changePct > 0 ? "+" : ""}${row.changePct}%`;
  return `- ${ROW_NAMES[row.id]}: ${row.current}${previous}${change}`;
}

function section(title: string, lines: readonly string[] | null): string {
  return lines === null
    ? `${title}: not available`
    : [`${title}:`, ...lines].join("\n");
}

// "October 2026": a "2026-10" would make 10 an allowed number.
const monthName = (month: string): string =>
  new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));

/** The only thing the model reads: computed numbers, no names and no customer text. */
export function summaryFacts(content: MonthlyReportContent): string {
  const { performance, reviews, posts } = content;
  const performanceLines =
    performance === null
      ? null
      : [
          ...performance.rows.map(rowLine),
          ...(performance.complete
            ? []
            : [
                "- Google has not published every day of both months, so no change is given.",
              ]),
        ];
  const reviewLines =
    reviews === null
      ? null
      : [
          ...reviews.rows.map(rowLine),
          reviews.rating === null
            ? `- all reviews on the profile: ${reviews.total}`
            : `- overall rating on the profile: ${reviews.rating} from ${reviews.total} reviews`,
        ];
  return [
    `Month: ${monthName(content.month)} (compared with ${monthName(content.previousMonth)})`,
    section("Google Business Profile performance", performanceLines),
    section("Reviews dated in the month", reviewLines),
    section("Posts", posts === null ? null : [rowLine(posts)]),
  ].join("\n\n");
}

const INDIC_DIGIT = /[٠-٩۰-۹]/g;

/** Every number written in a text, with Arabic-Indic digits and separators normalised. */
export function numbersIn(text: string): number[] {
  const normal = text
    // Both digit blocks end in 0-9 in their low four bits.
    .replace(INDIC_DIGIT, (d) => String(d.charCodeAt(0) & 0xf))
    .replace(/٫/g, ".")
    .replace(/(\d)[,٬](?=\d{3}(?!\d))/g, "$1");
  return (normal.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}

function clean(text: string): string {
  return text
    .replace(/\p{Extended_Pictographic}|\u200d|\ufe0f/gu, "")
    .replace(/[!¡]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const asSentence = (text: string): string =>
  /[.?؟]$/.test(text) ? text : `${text}.`;

/** The written part with every unknown number's sentence or bullet dropped; null when the summary has none left. */
export function verifyMonthlySummary(
  output: MonthlySummaryOutput,
  facts: string,
): Written | null {
  const allowed = new Set(numbersIn(facts));
  const known = (text: string): boolean =>
    text !== "" && numbersIn(text).every((n) => allowed.has(n));
  const keep = (items: readonly string[], max: number): string[] =>
    items.map(clean).filter(known).slice(0, max);

  const sentences = output.summary
    .split(/(?<=[.!?؟])\s+/u)
    .map(clean)
    .filter(known)
    .slice(0, MONTHLY_SUMMARY_LIMITS.sentences)
    .map(asSentence);
  if (sentences.length === 0) return null;
  return {
    summary: sentences.join(" "),
    highlights: keep(output.highlights, MONTHLY_SUMMARY_LIMITS.highlights),
    nextSteps: keep(output.nextSteps, MONTHLY_SUMMARY_LIMITS.nextSteps),
  };
}
