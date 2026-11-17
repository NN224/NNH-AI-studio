// scripts/demo-data/build-reviews.ts
// Turns a venue's review fixtures into review rows shaped like sync-reviews + review-analyzer
// leave them. Deterministic: the same slug and day give the same reviews.
import { reviewerName } from "./names";
import type {
  Fragments,
  ReplyPack,
  ReviewFixtures,
  ReviewLang,
  Stars,
} from "./types";

type Tone = "positive" | "neutral" | "negative";
type Priority = "urgent" | "high" | "normal" | "low";

interface Sentiment {
  score: number;
  label: "positive" | "negative" | "neutral" | "mixed";
  confidence: number;
  emotions: string[];
  aspects: Array<{
    aspect: string;
    sentiment: "positive" | "negative" | "neutral";
    mentions: string[];
  }>;
}

export interface DemoReview {
  index: number;
  reviewerName: string;
  starRating: Stars;
  comment: string | null;
  reply: string | null;
  isReplied: boolean;
  reviewDate: Date;
  sentimentAnalysis: Sentiment;
  issueCategories: string[];
  priority: Priority;
  analyzedAt: Date;
  /** One of the newest reviews kept unreplied on purpose. */
  featured: boolean;
}

const DAY_MS = 86_400_000;
const HISTORY_DAYS = 425; // about 14 months

/** mulberry32 seeded from a string: a repeatable stream of numbers in [0, 1). */
export function seededRandom(seed: string): () => number {
  let state = 0;
  for (let i = 0; i < seed.length; i++)
    state = Math.imul(state ^ seed.charCodeAt(i), 2654435761);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const toneOf = (rating: number): Tone =>
  rating >= 4 ? "positive" : rating === 3 ? "neutral" : "negative";

function lowShares(target: number): [number, number, number] {
  if (target >= 4.7) return [0.01, 0.01, 0.04];
  if (target >= 4.5) return [0.02, 0.02, 0.06];
  if (target >= 4.4) return [0.03, 0.02, 0.07];
  return [0.04, 0.04, 0.09];
}

/** Ratings of the older reviews so that all reviews average close to the target. */
export function olderRatings(f: ReviewFixtures, rand: () => number): Stars[] {
  const n = f.count - f.featured.length;
  const featuredSum = f.featured.reduce((s, r) => s + r.rating, 0);
  const [s1, s2, s3] = lowShares(f.targetAverage);
  const n1 = Math.round(n * s1);
  const n2 = Math.round(n * s2);
  const n3 = Math.round(n * s3);
  const rest = n - n1 - n2 - n3;
  const needed =
    Math.round(f.targetAverage * f.count) -
    featuredSum -
    (n1 + 2 * n2 + 3 * n3);
  const n5 = Math.min(rest, Math.max(0, needed - 4 * rest));
  const ratings: Stars[] = [
    ...Array<Stars>(n1).fill(1),
    ...Array<Stars>(n2).fill(2),
    ...Array<Stars>(n3).fill(3),
    ...Array<Stars>(rest - n5).fill(4),
    ...Array<Stars>(n5).fill(5),
  ];
  return shuffle(ratings, rand);
}

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const pickOne = <T>(items: readonly T[], rand: () => number): T =>
  items[Math.floor(rand() * items.length)];

/** One review text: opener, detail and closer in a varied combination. */
export function composeText(fragments: Fragments, rand: () => number): string {
  const shape = rand();
  const opener = pickOne(fragments.openers, rand);
  const detail = pickOne(fragments.details, rand);
  const closer = pickOne(fragments.closers, rand);
  if (shape < 0.2) return opener;
  if (shape < 0.5) return `${opener} ${detail}`;
  if (shape < 0.65) return `${detail} ${closer}`;
  return `${opener} ${detail} ${closer}`;
}

function sentimentFor(
  rating: Stars,
  hasText: boolean,
  aspects: readonly string[],
  rand: () => number,
): Sentiment {
  if (!hasText) {
    // review-analyzer's default for a review without text
    const label =
      rating >= 4 ? "positive" : rating <= 2 ? "negative" : "neutral";
    return {
      score: (rating - 3) / 2,
      label,
      confidence: 0.5,
      emotions: [],
      aspects: [],
    };
  }
  const base = { 1: -0.85, 2: -0.55, 3: 0.05, 4: 0.55, 5: 0.88 }[rating];
  const score = Math.max(
    -1,
    Math.min(1, Math.round((base + (rand() - 0.5) * 0.14) * 100) / 100),
  );
  const tone = toneOf(rating);
  const label = tone === "neutral" ? "mixed" : tone;
  const emotions = {
    positive: [
      ["happy", "satisfied"],
      ["grateful"],
      ["excited", "happy"],
      ["satisfied"],
    ],
    neutral: [
      ["disappointed", "hopeful"],
      ["satisfied", "disappointed"],
    ],
    negative: [
      ["disappointed", "frustrated"],
      ["disappointed"],
      ["frustrated"],
    ],
  }[tone];
  const first = pickOne(aspects, rand);
  const second = pickOne(aspects, rand);
  const aspectRows: Sentiment["aspects"] = [
    {
      aspect: first,
      sentiment: tone === "negative" ? "negative" : "positive",
      mentions: [],
    },
    ...(second !== first && rand() < 0.5
      ? [
          {
            aspect: second,
            sentiment:
              tone === "positive"
                ? ("positive" as const)
                : ("negative" as const),
            mentions: [],
          },
        ]
      : []),
  ];
  return {
    score,
    label,
    confidence: Math.round((0.78 + rand() * 0.17) * 100) / 100,
    emotions: [...pickOne(emotions, rand)],
    aspects: aspectRows,
  };
}

/** Same scoring as calculatePriority in lib/ai/review-analysis/index.ts. */
export function priorityFor(
  rating: Stars,
  score: number,
  majorIssues: number,
  isReplied: boolean,
): Priority {
  const points =
    { 1: 40, 2: 30, 3: 15, 4: 5, 5: 0 }[rating] +
    (score < -0.5 ? 20 : score < 0 ? 10 : 0) +
    majorIssues * 8 -
    (isReplied ? 20 : 0);
  if (points >= 60) return "urgent";
  if (points >= 40) return "high";
  if (points >= 20) return "normal";
  return "low";
}

function replyFor(
  pack: ReplyPack,
  tone: Tone,
  name: string,
  rand: () => number,
): string {
  const first = name.split(" ")[0];
  return pickOne(pack[tone], rand).replace(/\{name\}/g, first);
}

interface ReviewSeed {
  rating: Stars;
  text: string | null;
  lang: ReviewLang;
  date: Date;
  featured: boolean;
}

const RATING_ONLY_REPLY =
  "Thank you for your rating, {name}. We'd love to hear how we can do better, so please message us anytime.";

function replyText(
  seed: ReviewSeed,
  f: ReviewFixtures,
  name: string,
  rand: () => number,
): string {
  const tone = toneOf(seed.rating);
  if (seed.text === null && tone !== "positive") {
    return RATING_ONLY_REPLY.replace("{name}", name.split(" ")[0]);
  }
  return replyFor(
    f.replies[seed.text === null ? "en" : seed.lang],
    tone,
    name,
    rand,
  );
}

function finishReview(
  seed: ReviewSeed,
  index: number,
  f: ReviewFixtures,
  rand: () => number,
): DemoReview {
  const name = reviewerName(
    rand,
    seed.lang === "ar" && seed.text !== null,
    rand() < 0.6,
  );
  const tone = toneOf(seed.rating);
  // Older low-star reviews always got an answer; the open ones are the newest.
  const isReplied = !seed.featured && (tone === "negative" || rand() < 0.68);
  const sentiment = sentimentFor(
    seed.rating,
    seed.text !== null,
    f.aspects,
    rand,
  );
  const hasIssue =
    seed.text !== null && seed.text.length >= 10 && seed.rating <= 3;
  const issueCategories = hasIssue ? [pickOne(f.issues, rand)] : [];
  const majorIssues = hasIssue && seed.rating <= 2 ? 1 : 0;
  return {
    index,
    reviewerName: name,
    starRating: seed.rating,
    comment: seed.text,
    reply: isReplied ? replyText(seed, f, name, rand) : null,
    isReplied,
    reviewDate: seed.date,
    sentimentAnalysis: sentiment,
    issueCategories,
    priority: priorityFor(seed.rating, sentiment.score, majorIssues, isReplied),
    analyzedAt: new Date(seed.date.getTime() + 3 * 60_000),
    featured: seed.featured,
  };
}

function olderSeeds(
  f: ReviewFixtures,
  now: Date,
  rand: () => number,
): ReviewSeed[] {
  const newestFeatured = Math.max(...f.featured.map((r) => r.daysAgo));
  const used = new Set<string>();
  return olderRatings(f, rand).map((rating) => {
    const ageDays =
      newestFeatured + 1 + (HISTORY_DAYS - newestFeatured - 1) * rand() ** 1.7;
    const lang: ReviewLang = rand() < 0.25 ? "ar" : "en";
    let text: string | null = null;
    if (rand() >= 0.18) {
      const pack = f[lang][toneOf(rating)];
      text = composeText(pack, rand);
      for (let tries = 0; used.has(text) && tries < 6; tries++)
        text = composeText(pack, rand);
      used.add(text);
    }
    return {
      rating,
      text,
      lang,
      date: new Date(now.getTime() - ageDays * DAY_MS),
      featured: false,
    };
  });
}

/** Every review of a venue, newest first. */
export function buildReviews(
  slug: string,
  f: ReviewFixtures,
  now: Date,
): DemoReview[] {
  const rand = seededRandom(`${slug}|${now.toISOString().slice(0, 10)}`);
  const featured: ReviewSeed[] = f.featured.map((r) => ({
    rating: r.rating,
    text: r.text,
    lang: r.lang,
    date: new Date(now.getTime() - r.daysAgo * DAY_MS),
    featured: true,
  }));
  return [...featured, ...olderSeeds(f, now, rand)]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .map((seed, i) => finishReview(seed, i, f, rand));
}

/** The location row's totals, derived from the reviews like Google reports them. */
export function reviewTotals(reviews: readonly DemoReview[]): {
  averageRating: string;
  totalReviewCount: number;
} {
  const sum = reviews.reduce((s, r) => s + r.starRating, 0);
  return {
    averageRating: (sum / Math.max(1, reviews.length)).toFixed(1),
    totalReviewCount: reviews.length,
  };
}
