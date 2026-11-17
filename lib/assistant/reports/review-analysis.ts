// lib/assistant/reports/review-analysis.ts
// The "Review analysis" report, pure parts: what is sent to the model, the shape it must
// answer in, and the checks that keep only what the reviews really say. Numbers come from
// code; a quote survives only if it is verbatim text of a review that supports its theme.
import { z } from "zod";
import type {
  ReviewAnalysisContent,
  ReviewAnalysisStats,
  ReviewQuote,
  ReviewTheme,
} from "./types";

export const REVIEW_ANALYSIS_LIMITS = {
  /** Most recent reviews with text sent to the model. */
  maxReviews: 300,
  /** Characters of each comment sent to the model. */
  commentChars: 600,
  /** Below this many reviews with text there is nothing to analyse. */
  minReviews: 5,
  minSupport: 2,
  maxThemes: 5,
  maxQuotes: 2,
  maxSuggestions: 5,
  /** Shorter fragments ("good", "DJ") prove nothing as quotes. */
  minQuoteChars: 10,
} as const;

/** A stored review as the analysis reads it: never the reviewer's name. */
export interface ReviewRow {
  starRating: number;
  comment: string;
  reviewDate: Date;
}

/** Counts over every stored review of the location, from SQL. */
export type ReviewTotals = Pick<
  ReviewAnalysisStats,
  "total" | "withText" | "replied" | "ratingCounts"
>;

export interface PromptReview {
  /** 1-based position in the rows; the model cites reviews by it. */
  ref: number;
  rating: number;
  month: string;
  comment: string;
}

const modelTheme = z.object({
  title: z.string().describe("At most 6 words, no emojis or exclamation marks"),
  summary: z.string().describe("One or two sentences"),
  reviews: z
    .array(z.number())
    .describe("Refs of every review that clearly supports this theme"),
  quotes: z
    .array(z.string())
    .describe(
      "Up to 2 short passages copied exactly from those reviews, in their original language",
    ),
});

export const reviewAnalysisModelSchema = z.object({
  complaints: z.array(modelTheme),
  praise: z.array(modelTheme),
  suggestions: z.array(
    z.object({
      text: z.string().describe("One concrete action, one sentence"),
      theme: z
        .string()
        .describe(
          'The theme it answers: "complaint:N" or "praise:N", N counted from 1 in its list',
        ),
    }),
  ),
});
export type ReviewAnalysisModelOutput = z.infer<
  typeof reviewAnalysisModelSchema
>;

type VerifiedAnalysis = Omit<ReviewAnalysisContent, "stats">;
type ThemeKind = "complaint" | "praise";

const tidy = (text: string): string => text.replace(/\s+/g, " ").trim();
const monthOf = (date: Date): string => date.toISOString().slice(0, 7);
const dayOf = (date: Date): string => date.toISOString().slice(0, 10);

// The prompt escapes angle brackets, so the model may quote them escaped.
const unescapeQuote = (text: string): string =>
  tidy(text.replace(/&lt;/g, "<").replace(/&gt;/g, ">")).replace(
    /^["'“”«»]+|["'“”«»]+$/g,
    "",
  );

export function toPromptReviews(rows: readonly ReviewRow[]): PromptReview[] {
  return rows.map((row, index) => ({
    ref: index + 1,
    rating: row.starRating,
    month: monthOf(row.reviewDate),
    comment: tidy(row.comment).slice(0, REVIEW_ANALYSIS_LIMITS.commentChars),
  }));
}

export function buildReviewAnalysisStats(
  rows: readonly ReviewRow[],
  totals: ReviewTotals,
  rating: number | null,
): ReviewAnalysisStats {
  const times = rows.map((row) => row.reviewDate.getTime());
  const range =
    times.length === 0
      ? { from: null, to: null }
      : {
          from: dayOf(new Date(Math.min(...times))),
          to: dayOf(new Date(Math.max(...times))),
        };
  return { ...totals, read: rows.length, ...range, rating };
}

function supportingRows(
  refs: readonly number[],
  rows: readonly ReviewRow[],
): ReviewRow[] {
  const valid = refs.filter(
    (ref) => Number.isInteger(ref) && ref >= 1 && ref <= rows.length,
  );
  return [...new Set(valid)].map((ref) => rows[ref - 1]);
}

function verifiedQuotes(
  quotes: readonly string[],
  support: readonly ReviewRow[],
): ReviewQuote[] {
  const comments = support.map((row) => ({ row, text: tidy(row.comment) }));
  const kept = quotes
    .map(unescapeQuote)
    .filter((text) => text.length >= REVIEW_ANALYSIS_LIMITS.minQuoteChars)
    .flatMap((text) => {
      const match = comments.find((c) => c.text.includes(text));
      return match === undefined
        ? []
        : [
            {
              text,
              rating: match.row.starRating,
              month: monthOf(match.row.reviewDate),
            },
          ];
    });
  return kept
    .filter((quote, i) => kept.findIndex((q) => q.text === quote.text) === i)
    .slice(0, REVIEW_ANALYSIS_LIMITS.maxQuotes);
}

function verifyThemes(
  kind: ThemeKind,
  themes: ReviewAnalysisModelOutput["praise"],
  rows: readonly ReviewRow[],
): ReviewTheme[] {
  return themes
    .flatMap((theme, index) => {
      const support = supportingRows(theme.reviews, rows);
      const title = tidy(theme.title);
      if (title === "" || support.length < REVIEW_ANALYSIS_LIMITS.minSupport) {
        return [];
      }
      return [
        {
          id: `${kind}-${index + 1}`,
          title,
          summary: tidy(theme.summary),
          count: support.length,
          quotes: verifiedQuotes(theme.quotes, support),
        },
      ];
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, REVIEW_ANALYSIS_LIMITS.maxThemes);
}

const THEME_REF = /^(complaint|praise)\s*[:\-#]?\s*(\d+)$/i;

function verifySuggestions(
  suggestions: ReviewAnalysisModelOutput["suggestions"],
  themeIds: ReadonlySet<string>,
): ReviewAnalysisContent["suggestions"] {
  return suggestions
    .flatMap((suggestion) => {
      const match = THEME_REF.exec(suggestion.theme.trim());
      const theme =
        match === null ? "" : `${match[1].toLowerCase()}-${Number(match[2])}`;
      const text = tidy(suggestion.text);
      return text !== "" && themeIds.has(theme) ? [{ text, theme }] : [];
    })
    .slice(0, REVIEW_ANALYSIS_LIMITS.maxSuggestions);
}

/** What survives of the model's answer once every id, quote and theme reference is checked. */
export function verifyReviewAnalysis(
  output: ReviewAnalysisModelOutput,
  rows: readonly ReviewRow[],
): VerifiedAnalysis {
  const complaints = verifyThemes("complaint", output.complaints, rows);
  const praise = verifyThemes("praise", output.praise, rows);
  const themeIds = new Set([...complaints, ...praise].map((theme) => theme.id));
  return {
    complaints,
    praise,
    suggestions: verifySuggestions(output.suggestions, themeIds),
  };
}
