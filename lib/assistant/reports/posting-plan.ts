// lib/assistant/reports/posting-plan.ts
// The "4-week posting plan" report, pure parts: the dates (from code, never from the model),
// the shape the model answers in, and the checks that drop any post stating a price,
// percentage, phone number or link the venue's own material does not state.
import { z } from "zod";
import { cleanGeneratedPostContent } from "@/lib/ai/prompts/post-generator";
import { GOOGLE_POST_MAX_CHARS } from "@/lib/posts/post-ai-helpers";
import type { PostingPlanItem } from "./types";

export const POSTING_PLAN_LIMITS = {
  /** Two posts a week for four weeks. */
  slots: 8,
  weeks: 4,
  /** Below this many surviving posts the plan is not saved. */
  minPosts: 4,
  /** Published posts sent so the plan does not repeat them. */
  recentPosts: 10,
  minChars: 120,
  maxChars: GOOGLE_POST_MAX_CHARS,
  // The prompt asks for 6; the cut is only a guard, so a 7-word title is not chopped mid-phrase.
  topicWords: 10,
  /** Characters of each customer-written field sent to the model. */
  fieldChars: 1500,
} as const;

/** Days after tomorrow of each slot: two fixed weekdays, 3 then 4 days apart. */
const SLOT_OFFSETS = [0, 3, 7, 10, 14, 17, 21, 24] as const;
const PLAN_TIME_ZONE = "Asia/Dubai";
const DAY_MS = 86_400_000;

/** Everything the model is told about the venue. */
export interface PlanPromptInput {
  businessName: string;
  category: string | null;
  businessType: string | null;
  description: string | null;
  keyServices: readonly string[];
  knowledge: readonly { question: string; answer: string }[];
  knowledgeText: string | null;
  /** Shown only to avoid repeating them; never a source of facts. */
  recentPosts: readonly string[];
  /** What people searched on Google; never a source of facts. */
  searchTerms: readonly string[];
  neverMention: readonly string[];
  allowEmojis: boolean;
}

/** What the verifier checks posts against. */
export interface PlanSource {
  /** The venue's own facts as one text (see planMaterial). */
  material: string;
  recentPosts: readonly string[];
  allowEmojis: boolean;
  neverMention: readonly string[];
}

export const postingPlanModelSchema = z.object({
  posts: z.array(
    z.object({
      topic: z.string().describe("At most 6 words"),
      text: z.string().describe("The full post text, ready to publish"),
      photo: z
        .string()
        .describe(
          "One line: what kind of the venue's own photo fits this post",
        ),
    }),
  ),
});
export type PostingPlanModelOutput = z.infer<typeof postingPlanModelSchema>;

const addDays = (day: string, days: number): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);

/** Tomorrow in Dubai time and the eight slot dates from it (YYYY-MM-DD). */
export function planSlotDates(now: Date): { start: string; dates: string[] } {
  // en-CA formats as YYYY-MM-DD.
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: PLAN_TIME_ZONE,
  }).format(now);
  const start = addDays(today, 1);
  return { start, dates: SLOT_OFFSETS.map((days) => addDays(start, days)) };
}

/** The venue's own facts; the only text a number, phone or link may come from. */
export function planMaterial(input: PlanPromptInput): string {
  return [
    input.businessName,
    input.category ?? "",
    input.description ?? "",
    ...input.keyServices,
    ...input.knowledge.flatMap((entry) => [entry.question, entry.answer]),
    input.knowledgeText ?? "",
  ].join("\n");
}

const ARABIC_DIGITS = /[٠-٩]/g;
const westernDigits = (text: string): string =>
  text.replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660));

const CURRENCY =
  "(?:\\b(?:AED|USD|EUR|GBP|SAR|Dhs?|dirhams?|dollars?)\\b|\\$|€|£|د\\.إ|درهم|دراهم|ريال|دولار)";
const NUMBER = "(\\d[\\d,.]*\\d|\\d)";
const AMOUNT = new RegExp(
  `${CURRENCY}\\s?${NUMBER}|${NUMBER}\\s?${CURRENCY}`,
  "gi",
);
const PERCENT = new RegExp(
  `${NUMBER}\\s?(?:%|٪|percent|per cent|بالمئة|بالمائة|في المئة)`,
  "gi",
);
const PHONE = /\+?\d[\d\s().-]{5,}\d/g;
const URL =
  /https?:\/\/[^\s]+|www\.[^\s]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|ae|net|org|io|co|me|info|biz|app|link)\b[^\s]*/gi;
const HASHTAG = /(^|\s)#[\p{L}\p{N}_]+/u;
const EMOJI =
  /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|\u{FE0F}|\u{200D}/gu;

const numberOf = (raw: string): string => raw.replace(/,/g, "");
const phoneKey = (raw: string): string => raw.replace(/\D/g, "").slice(-8);
const urlKey = (raw: string): string =>
  raw
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[).,;:!?'"]+$/, "")
    .replace(/\/$/, "");

function claimsOf(
  text: string,
): Record<"amount" | "percent" | "phone" | "url", string[]> {
  const plain = westernDigits(text);
  const all = (re: RegExp, key: (m: RegExpMatchArray) => string): string[] =>
    [...plain.matchAll(re)].map(key).filter((value) => value !== "");
  return {
    amount: all(AMOUNT, (m) => numberOf(m[1] ?? m[2] ?? "")),
    percent: all(PERCENT, (m) => numberOf(m[1] ?? "")),
    // Seven or more digits: shorter runs are times, years or prices, not phone numbers.
    phone: all(PHONE, (m) =>
      m[0].replace(/\D/g, "").length >= 7 ? phoneKey(m[0]) : "",
    ),
    url: all(URL, (m) => urlKey(m[0])),
  };
}

/** True when every amount, percentage, phone number and link in text is in the material. */
function claimsAreSourced(text: string, material: string): boolean {
  const found = claimsOf(text);
  const known = claimsOf(material);
  const materialLower = material.toLowerCase();
  return (
    found.amount.every((n) => known.amount.includes(n)) &&
    found.percent.every((n) => known.percent.includes(n)) &&
    found.phone.every((p) => known.phone.includes(p)) &&
    found.url.every((u) => materialLower.includes(u))
  );
}

/** Lower case letters and digits only, for duplicate checks. */
const normalise = (text: string): string =>
  westernDigits(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

function isNearDuplicate(a: string, b: string): boolean {
  const [x, y] = [normalise(a), normalise(b)];
  if (x === y || x.includes(y) || y.includes(x)) return true;
  const wordsX = new Set(x.split(" "));
  const wordsY = new Set(y.split(" "));
  const shared = [...wordsX].filter((word) => wordsY.has(word)).length;
  return shared / new Set([...wordsX, ...wordsY]).size >= 0.8;
}

const tidyLine = (text: string): string => text.replace(/\s+/g, " ").trim();

function tidyText(text: string, allowEmojis: boolean): string {
  const stripped = allowEmojis ? text : text.replace(EMOJI, "");
  return cleanGeneratedPostContent(stripped)
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function textIsAcceptable(text: string, source: PlanSource): boolean {
  const lower = text.toLowerCase();
  return (
    text.length >= POSTING_PLAN_LIMITS.minChars &&
    text.length <= POSTING_PLAN_LIMITS.maxChars &&
    !HASHTAG.test(text) &&
    !source.neverMention.some(
      (term) => term.trim() !== "" && lower.includes(term.trim().toLowerCase()),
    ) &&
    claimsAreSourced(text, source.material)
  );
}

/** The posts that pass every check, in the model's order, each on the next free slot date. */
export function verifyPostingPlan(
  output: PostingPlanModelOutput,
  source: PlanSource,
  dates: readonly string[],
): PostingPlanItem[] {
  const kept = output.posts.reduce<Omit<PostingPlanItem, "date">[]>(
    (acc, post) => {
      const text = tidyText(post.text, source.allowEmojis);
      const topic = tidyLine(post.topic.replace(EMOJI, ""))
        .split(" ")
        .slice(0, POSTING_PLAN_LIMITS.topicWords)
        .join(" ");
      const duplicate = [...acc.map((p) => p.text), ...source.recentPosts].some(
        (other) => isNearDuplicate(text, other),
      );
      return topic === "" || duplicate || !textIsAcceptable(text, source)
        ? acc
        : [...acc, { topic, text, photo: tidyLine(post.photo) }];
    },
    [],
  );
  return kept
    .slice(0, dates.length)
    .map((post, index) => ({ date: dates[index], ...post }));
}
