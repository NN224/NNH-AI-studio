// lib/assistant/reports/monthly-report.ts
// The "Monthly report": the last full calendar month in Dubai time against the month before.
// Pure: every number is counted here from loaded facts; a model only writes the optional summary.
import { percentChange } from "@/lib/google/performance-window";
import { buildSearchTerms, type SearchTermsInput } from "./search-terms";
import type { MonthlyReportContent, MonthlyRow, MonthlyRowId } from "./types";

const MONTHLY_REPORT_LIMITS = { searchTerms: 5 } as const;

// The UAE keeps UTC+4 all year (no daylight saving), so a fixed offset is exact.
const DUBAI_OFFSET_MS = 4 * 3_600_000;
const DAY_MS = 86_400_000;

export interface ReportMonth {
  /** "YYYY-MM". */
  month: string;
  /** Calendar days for Google's daily metrics ("YYYY-MM-DD"). */
  firstDay: string;
  lastDay: string;
  /** Instants of midnight in Dubai at the start of the month and of the next one. */
  start: Date;
  end: Date;
}

const isoDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

function monthAt(year: number, monthIndex: number): ReportMonth {
  const first = Date.UTC(year, monthIndex, 1);
  const next = Date.UTC(year, monthIndex + 1, 1);
  return {
    month: isoDay(first).slice(0, 7),
    firstDay: isoDay(first),
    lastDay: isoDay(next - DAY_MS),
    start: new Date(first - DUBAI_OFFSET_MS),
    end: new Date(next - DUBAI_OFFSET_MS),
  };
}

/** The last full calendar month in Dubai at `now`, and the month before it. */
export function monthlyReportMonths(now: Date): {
  current: ReportMonth;
  previous: ReportMonth;
} {
  const dubai = new Date(now.getTime() + DUBAI_OFFSET_MS);
  const year = dubai.getUTCFullYear();
  const month = dubai.getUTCMonth();
  return {
    current: monthAt(year, month - 1),
    previous: monthAt(year, month - 2),
  };
}

/** Google's numbers for one month, as the Performance tab sums them. */
export interface PerformanceMonth {
  /** The last day Google published (trailing zero days are treated as not yet published). */
  through: string | null;
  views: number;
  viewsSearch: number;
  viewsMaps: number;
  calls: number;
  directions: number;
  website: number;
  bookings: number;
}

/** Reviews dated inside one month. */
export interface ReviewMonth {
  count: number;
  /** Average stars of those reviews; null when there are none. */
  average: number | null;
  replied: number;
  /** 1 to 3 stars, the app's low-star rule. */
  lowStar: number;
}

/** null on a section means its source failed. */
export interface MonthlyReportFacts {
  venue: string;
  month: string;
  previousMonth: string;
  performance: {
    current: PerformanceMonth;
    previous: PerformanceMonth | null;
  } | null;
  reviews: {
    current: ReviewMonth;
    previous: ReviewMonth;
    rating: number | null;
    total: number;
  } | null;
  posts: { current: number; previous: number } | null;
  searchTerms: {
    keywords: SearchTermsInput["months"][number]["keywords"];
    hidden: readonly string[];
  } | null;
}

/** Whole percent against the month before; null without a previous value above 0. */
export function changePercent(
  current: number,
  previous: number | null,
): number | null {
  return previous === null ? null : percentChange(current, previous);
}

const oneDecimal = (value: number): number => Math.round(value * 10) / 10;

function compared(
  id: MonthlyRowId,
  current: number,
  previous: number | null,
  withPercent: boolean,
): MonthlyRow {
  return {
    id,
    current,
    previous,
    changePct: withPercent ? changePercent(current, previous) : null,
  };
}

const PERFORMANCE_ROWS: ReadonlyArray<
  [MonthlyRowId, keyof Omit<PerformanceMonth, "through">]
> = [
  ["views", "views"],
  ["views_search", "viewsSearch"],
  ["views_maps", "viewsMaps"],
  ["calls", "calls"],
  ["directions", "directions"],
  ["website", "website"],
  ["bookings", "bookings"],
];

function performanceSection(
  facts: NonNullable<MonthlyReportFacts["performance"]>,
  lastDays: { current: string; previous: string },
): NonNullable<MonthlyReportContent["performance"]> {
  const { current, previous } = facts;
  // Never a percent from partial data: both months must be published to their last day.
  const complete =
    current.through === lastDays.current &&
    previous?.through === lastDays.previous;
  const rows = PERFORMANCE_ROWS.filter(
    ([id, key]) =>
      id !== "bookings" || current[key] > 0 || (previous?.[key] ?? 0) > 0,
  ).map(([id, key]) =>
    compared(id, current[key], previous?.[key] ?? null, complete),
  );
  return { rows, complete };
}

function reviewsSection(
  facts: NonNullable<MonthlyReportFacts["reviews"]>,
): NonNullable<MonthlyReportContent["reviews"]> {
  const { current, previous } = facts;
  const rating: MonthlyRow[] =
    current.average === null
      ? []
      : [
          compared(
            "reviews_rating",
            oneDecimal(current.average),
            previous.average === null ? null : oneDecimal(previous.average),
            false,
          ),
        ];
  return {
    rows: [
      compared("reviews_new", current.count, previous.count, true),
      ...rating,
      compared("reviews_replied", current.replied, previous.replied, false),
      compared("reviews_low", current.lowStar, previous.lowStar, false),
    ],
    rating: facts.rating,
    total: facts.total,
  };
}

function topSearchTerms(
  facts: NonNullable<MonthlyReportFacts["searchTerms"]>,
  month: string,
): NonNullable<MonthlyReportContent["searchTerms"]> {
  // The search terms report's own rules: hidden terms out, highest count first.
  const built = buildSearchTerms({
    months: [{ month, keywords: facts.keywords }],
    hidden: facts.hidden,
    profile: { description: null, categories: [], postTexts: [] },
  });
  return (built?.terms ?? [])
    .slice(0, MONTHLY_REPORT_LIMITS.searchTerms)
    .map(({ term, value, below }) => ({ term, value, below }));
}

/** The numbers of the report, or null when performance and reviews both failed. */
export function buildMonthlyReport(
  facts: MonthlyReportFacts,
): MonthlyReportContent | null {
  if (facts.performance === null && facts.reviews === null) return null;
  const lastDay = (month: string): string =>
    monthAt(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1).lastDay;
  return {
    venue: facts.venue,
    month: facts.month,
    previousMonth: facts.previousMonth,
    performance:
      facts.performance === null
        ? null
        : performanceSection(facts.performance, {
            current: lastDay(facts.month),
            previous: lastDay(facts.previousMonth),
          }),
    reviews: facts.reviews === null ? null : reviewsSection(facts.reviews),
    posts:
      facts.posts === null
        ? null
        : compared("posts", facts.posts.current, facts.posts.previous, true),
    searchTerms:
      facts.searchTerms === null
        ? null
        : topSearchTerms(facts.searchTerms, facts.month),
    written: null,
    writtenMissing: null,
  };
}
