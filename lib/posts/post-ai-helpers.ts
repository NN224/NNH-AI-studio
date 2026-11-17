import type { AITone, PostTopicType } from "@/lib/validations/post";

export const HARD_RULE =
  "HARD RULE: Never state a star rating, review count, price, award or statistic other than the exact values provided; if unsure, do not mention numbers.";

export type PostAiTopic = "event" | "offer" | "menu" | "update";

interface MappedTopicContext {
  topicType: PostTopicType;
  eventTitle?: string;
  offerDetails?: string;
  noteInstruction?: string;
}

export interface LocationAddress {
  locality?: string | null;
  city?: string | null;
  administrativeArea?: string | null;
}

/**
 * Extracts city/locality from address object
 */
export function getLocationCity(
  address: LocationAddress | null,
): string | null {
  if (address === null || address === undefined) {
    return null;
  }
  if (typeof address.locality === "string" && address.locality.trim() !== "") {
    return address.locality.trim();
  }
  if (typeof address.city === "string" && address.city.trim() !== "") {
    return address.city.trim();
  }
  if (
    typeof address.administrativeArea === "string" &&
    address.administrativeArea.trim() !== ""
  ) {
    return address.administrativeArea.trim();
  }
  return null;
}

/**
 * Maps incoming UI post topics ("event", "offer", "menu", "update") to prompt context
 */
export function mapTopicToContext(
  topic: PostAiTopic,
  note?: string,
): MappedTopicContext {
  const trimmedNote = note?.trim();
  const hasNote = Boolean(trimmedNote && trimmedNote.length > 0);

  switch (topic) {
    case "event":
      return {
        topicType: "EVENT",
        eventTitle: hasNote ? trimmedNote : undefined,
        noteInstruction: hasNote ? `Event details: ${trimmedNote}` : undefined,
      };

    case "offer":
      return {
        topicType: "OFFER",
        offerDetails: hasNote ? trimmedNote : undefined,
        noteInstruction: hasNote ? `Offer details: ${trimmedNote}` : undefined,
      };

    case "menu":
      return {
        topicType: "STANDARD",
        noteInstruction: hasNote
          ? `Focus on new item on the menu: ${trimmedNote}`
          : "Highlight new addition to the menu or seasonal specials.",
      };

    case "update":
    default:
      return {
        topicType: "STANDARD",
        noteInstruction: hasNote
          ? `Business update: ${trimmedNote}`
          : undefined,
      };
  }
}

/** Google's limit on a post's text; the composer enforces the same number. */
export const GOOGLE_POST_MAX_CHARS = 1500;

/**
 * Enforces the strict 1500-char limit for Google Business Profile posts
 */
export function enforcePostCharLimit(
  text: string,
  maxLen = GOOGLE_POST_MAX_CHARS,
): string {
  if (!text || text.length <= maxLen) {
    return text ?? "";
  }

  const sliced = text.slice(0, maxLen);
  const lastPunctuation = Math.max(
    sliced.lastIndexOf(". "),
    sliced.lastIndexOf("! "),
    sliced.lastIndexOf("? "),
    sliced.lastIndexOf(".\n"),
  );

  // If punctuation found within the last 20%, truncate neatly at sentence boundary
  if (lastPunctuation > maxLen * 0.8) {
    return sliced.slice(0, lastPunctuation + 1).trim();
  }

  // Otherwise truncate at the last space
  const lastSpace = sliced.lastIndexOf(" ");
  if (lastSpace > maxLen * 0.8) {
    return sliced.slice(0, lastSpace).trim();
  }

  return sliced.trim();
}

/**
 * Calculates remaining writes after 1 write is consumed
 */
export function calculateRemainingWrites(remainingBefore: number): number {
  if (!Number.isFinite(remainingBefore)) {
    return Infinity;
  }
  return Math.max(0, remainingBefore - 1);
}

/**
 * Resolves a raw DNA voice tone to a supported AITone
 */
export function resolveTone(tone?: string | null): AITone {
  const normalized = (tone ?? "").toLowerCase().trim();
  if (
    normalized === "professional" ||
    normalized === "friendly" ||
    normalized === "urgent" ||
    normalized === "promotional" ||
    normalized === "casual"
  ) {
    return normalized as AITone;
  }
  return "friendly";
}
