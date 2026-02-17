/**
 * NNH AI Studio - Memory Injector
 *
 * Builds memory context sections for injection into system prompts.
 * Formats memories in a way that's useful for the AI to understand context.
 */

import type { BusinessMemory } from "@/lib/db/schema";
import type { RelevantMemory } from "./index";
import {
  getAllMemories,
  getMemoriesByType,
  getRelevantMemories,
  PREFERENCE_KEYS,
} from "./index";

// =============================================================================
// TYPES
// =============================================================================

export interface MemoryContext {
  preferences: BusinessMemory[];
  patterns: BusinessMemory[];
  decisions: BusinessMemory[];
  insights: BusinessMemory[];
  relevant: RelevantMemory[];
}

export interface MemoryInjectionOptions {
  /** Include preferences section */
  includePreferences?: boolean;
  /** Include patterns section */
  includePatterns?: boolean;
  /** Include past decisions */
  includeDecisions?: boolean;
  /** Include insights */
  includeInsights?: boolean;
  /** Include semantically relevant memories based on user message */
  includeRelevant?: boolean;
  /** User message for semantic relevance (required if includeRelevant is true) */
  userMessage?: string;
  /** Maximum memories per section */
  maxPerSection?: number;
  /** Language for formatting (ar/en) */
  language?: "ar" | "en";
}

// =============================================================================
// MEMORY LOADING
// =============================================================================

/**
 * Load all memory context for a location
 */
export async function loadMemoryContext(
  locationId: string,
  options?: MemoryInjectionOptions,
): Promise<MemoryContext> {
  const {
    includePreferences = true,
    includePatterns = true,
    includeDecisions = false,
    includeInsights = true,
    includeRelevant = false,
    userMessage,
    maxPerSection = 5,
  } = options || {};

  const context: MemoryContext = {
    preferences: [],
    patterns: [],
    decisions: [],
    insights: [],
    relevant: [],
  };

  // Load memories in parallel
  const promises: Promise<void>[] = [];

  if (includePreferences) {
    promises.push(
      getMemoriesByType(locationId, "preference").then((memories) => {
        context.preferences = memories.slice(0, maxPerSection);
      }),
    );
  }

  if (includePatterns) {
    promises.push(
      getMemoriesByType(locationId, "pattern").then((memories) => {
        context.patterns = memories.slice(0, maxPerSection);
      }),
    );
  }

  if (includeDecisions) {
    promises.push(
      getMemoriesByType(locationId, "decision").then((memories) => {
        context.decisions = memories.slice(0, maxPerSection);
      }),
    );
  }

  if (includeInsights) {
    promises.push(
      getMemoriesByType(locationId, "insight").then((memories) => {
        context.insights = memories.slice(0, maxPerSection);
      }),
    );
  }

  if (
    (includeRelevant ?? false) === true &&
    (userMessage ?? "").trim() !== ""
  ) {
    const msg = userMessage as string;
    promises.push(
      getRelevantMemories(locationId, msg, {
        limit: maxPerSection,
        minSimilarity: 0.5,
      }).then((memories) => {
        context.relevant = memories;
      }),
    );
  }

  await Promise.all(promises);

  return context;
}

// =============================================================================
// FORMATTING FUNCTIONS
// =============================================================================

/**
 * Format a single memory value for display
 */
function formatMemoryValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return value.toString();
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    // Handle common value structures
    if ("style" in obj) return String(obj.style);
    if ("value" in obj) return String(obj.value);
    // Default to JSON for complex objects
    return JSON.stringify(value);
  }
  return String(value);
}

/**
 * Format a preference key to a human-readable label
 */
function formatPreferenceKey(
  key: string,
  language: "ar" | "en" = "en",
): string {
  const labels: Record<string, { en: string; ar: string }> = {
    [PREFERENCE_KEYS.RESPONSE_STYLE]: {
      en: "Response Style",
      ar: "اسلوب الرد",
    },
    [PREFERENCE_KEYS.PREFERRED_LANGUAGE]: {
      en: "Preferred Language",
      ar: "اللغة المفضلة",
    },
    [PREFERENCE_KEYS.AUTO_APPROVE_5STAR]: {
      en: "Auto-approve 5-star reviews",
      ar: "موافقة تلقائية على 5 نجوم",
    },
    [PREFERENCE_KEYS.AUTO_APPROVE_4STAR]: {
      en: "Auto-approve 4-star reviews",
      ar: "موافقة تلقائية على 4 نجوم",
    },
    [PREFERENCE_KEYS.EMOJI_PREFERENCE]: {
      en: "Emoji Usage",
      ar: "استخدام الايموجي",
    },
    [PREFERENCE_KEYS.RESPONSE_LENGTH]: {
      en: "Response Length",
      ar: "طول الرد",
    },
    [PREFERENCE_KEYS.SIGNATURE_STYLE]: {
      en: "Signature Style",
      ar: "اسلوب التوقيع",
    },
    [PREFERENCE_KEYS.BUSY_DAYS]: {
      en: "Busy Days",
      ar: "ايام الذروة",
    },
    [PREFERENCE_KEYS.PEAK_HOURS]: {
      en: "Peak Hours",
      ar: "ساعات الذروة",
    },
    [PREFERENCE_KEYS.COMMON_COMPLAINTS]: {
      en: "Common Complaints",
      ar: "الشكاوي الشائعة",
    },
  };

  const label = labels[key];
  if (label !== undefined && label !== null) return label[language];

  // Fallback: convert snake_case to Title Case
  return key
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Format preferences section for prompt
 */
function formatPreferencesSection(
  preferences: BusinessMemory[],
  language: "ar" | "en" = "en",
): string {
  if (preferences.length === 0) return "";

  const header =
    language === "ar" ? "**تفضيلات المستخدم:**" : "**User Preferences:**";
  const lines = preferences.map((p) => {
    const label = formatPreferenceKey(p.key, language);
    const value = formatMemoryValue(p.value);
    return `- ${label}: ${value}`;
  });

  return `${header}\n${lines.join("\n")}`;
}

/**
 * Format patterns section for prompt
 */
function formatPatternsSection(
  patterns: BusinessMemory[],
  language: "ar" | "en" = "en",
): string {
  if (patterns.length === 0) return "";

  const header =
    language === "ar" ? "**انماط ملاحظة:**" : "**Observed Patterns:**";
  const lines = patterns.map((p) => {
    const value = p.value as Record<string, unknown> | null;
    if (
      value !== undefined &&
      value !== null &&
      "responseSample" in value &&
      value.responseSample !== undefined &&
      value.responseSample !== null
    ) {
      // Successful response pattern
      return `- Successful response pattern (used ${p.usageCount}x)`;
    }
    return `- ${p.key}: ${formatMemoryValue(value)}`;
  });

  return `${header}\n${lines.join("\n")}`;
}

/**
 * Format insights section for prompt
 */
function formatInsightsSection(
  insights: BusinessMemory[],
  language: "ar" | "en" = "en",
): string {
  if (insights.length === 0) return "";

  const header = language === "ar" ? "**رؤى AI:**" : "**AI Insights:**";
  const lines = insights.map((i) => {
    const value = i.value as Record<string, unknown> | null;
    if (
      value !== undefined &&
      value !== null &&
      (value.title ?? "").toString().trim() !== "" &&
      (value.description ?? "").toString().trim() !== ""
    ) {
      return `- ${value.title}: ${value.description}`;
    }
    return `- ${i.key}: ${formatMemoryValue(value)}`;
  });

  return `${header}\n${lines.join("\n")}`;
}

/**
 * Format relevant memories section for prompt
 */
function formatRelevantSection(
  relevant: RelevantMemory[],
  language: "ar" | "en" = "en",
): string {
  if (relevant.length === 0) return "";

  const header =
    language === "ar" ? "**سياق ذو صلة:**" : "**Relevant Context:**";
  const lines = relevant.map((r) => {
    const score =
      (r.relevanceScore ?? 0) !== 0 && !Number.isNaN(r.relevanceScore)
        ? ` (${Math.round((r.relevanceScore ?? 0) * 100)}% relevant)`
        : "";
    return `- [${r.memoryType}] ${r.key}: ${formatMemoryValue(r.value)}${score}`;
  });

  return `${header}\n${lines.join("\n")}`;
}

// =============================================================================
// MAIN BUILDER
// =============================================================================

/**
 * Build the complete memory context section for injection into system prompt
 */
export function buildMemorySection(
  context: MemoryContext,
  options?: {
    language?: "ar" | "en";
    includeHeader?: boolean;
  },
): string {
  const { language = "en", includeHeader = true } = options || {};

  const sections: string[] = [];

  // Add preferences
  const preferencesSection = formatPreferencesSection(
    context.preferences,
    language,
  );
  if (preferencesSection) sections.push(preferencesSection);

  // Add patterns
  const patternsSection = formatPatternsSection(context.patterns, language);
  if (patternsSection) sections.push(patternsSection);

  // Add insights
  const insightsSection = formatInsightsSection(context.insights, language);
  if (insightsSection) sections.push(insightsSection);

  // Add relevant context
  const relevantSection = formatRelevantSection(context.relevant, language);
  if (relevantSection) sections.push(relevantSection);

  if (sections.length === 0) return "";

  const content = sections.join("\n\n");

  if (includeHeader) {
    const header =
      language === "ar"
        ? "<business_memory>\n**ذاكرة الـ AI عن هذا البزنس:**"
        : "<business_memory>\n**AI Memory about this business:**";
    const footer = "</business_memory>";
    return `${header}\n\n${content}\n${footer}`;
  }

  return content;
}

/**
 * Quick helper to load and build memory section in one call
 */
export async function getMemoryPromptSection(
  locationId: string,
  options?: MemoryInjectionOptions,
): Promise<string> {
  const context = await loadMemoryContext(locationId, options);
  return buildMemorySection(context, {
    language: options?.language,
    includeHeader: true,
  });
}

// =============================================================================
// EXPORT UTILITIES
// =============================================================================

export { getAllMemories, getMemoriesByType, getRelevantMemories };
