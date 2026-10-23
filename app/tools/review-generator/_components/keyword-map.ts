import type { ReviewType } from "./types";

const KEYWORD_MAP: Record<string, string[]> = {
  food: [
    "food",
    "meal",
    "dish",
    "menu",
    "taste",
    "delicious",
    "flavor",
    "cuisine",
    "appetizer",
    "dessert",
    "lunch",
    "dinner",
    "breakfast",
  ],
  service: [
    "service",
    "server",
    "waiter",
    "waitress",
    "host",
    "attentive",
    "helpful",
    "rude",
    "slow service",
    "fast service",
  ],
  staff: [
    "staff",
    "team",
    "employee",
    "manager",
    "friendly staff",
    "professional",
    "courteous",
    "rude staff",
  ],
  price: [
    "price",
    "expensive",
    "cheap",
    "affordable",
    "overpriced",
    "value",
    "worth",
    "cost",
    "bill",
    "pricing",
  ],
  location: [
    "location",
    "area",
    "neighborhood",
    "convenient",
    "accessible",
    "parking",
    "hard to find",
  ],
  wait: [
    "wait",
    "waiting",
    "long wait",
    "quick",
    "reservation",
    "queue",
    "line",
    "busy",
  ],
  quality: [
    "quality",
    "excellent",
    "poor",
    "outstanding",
    "mediocre",
    "amazing",
    "terrible",
    "great quality",
  ],
  clean: [
    "clean",
    "dirty",
    "hygiene",
    "sanitary",
    "spotless",
    "messy",
    "tidy",
    "neat",
  ],
  ambiance: [
    "ambiance",
    "atmosphere",
    "vibe",
    "decor",
    "music",
    "cozy",
    "comfortable",
    "noisy",
    "quiet",
    "lighting",
  ],
  delivery: [
    "delivery",
    "takeout",
    "pickup",
    "courier",
    "packaging",
    "order arrived",
  ],
  experience: [
    "experience",
    "visit",
    "trip",
    "time",
    "enjoyed",
    "disappointed",
    "impressed",
    "overall",
  ],
};

export function detectKeywords(text: string): string[] {
  const lowerText = text.toLowerCase();
  const detected: string[] = [];

  for (const [category, keywords] of Object.entries(KEYWORD_MAP)) {
    if (keywords.some((kw) => lowerText.includes(kw))) {
      detected.push(category);
    }
  }

  return detected.length > 0 ? detected : ["experience"];
}

export function getReviewType(stars: number): ReviewType {
  if (stars >= 4) return "positive";
  if (stars >= 3) return "mixed";
  return "negative";
}
