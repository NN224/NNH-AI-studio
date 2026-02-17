// lib/ai/prompts/context-builder.ts

/**
 * Context Builder - Injects location and Business DNA into prompts
 *
 * This handles all the dynamic business-specific context.
 */

/**
 * FAQ entry from knowledge base
 */
interface FAQEntry {
  question: string;
  answer: string;
  category: string | null;
}

/**
 * Enhanced Business DNA with knowledge base
 */
export interface EnhancedBusinessDNA {
  voiceTone: string;
  languageStyle: string;
  useEmojis: boolean;
  signature: string | null;
  businessType: string;
  keyServices: string[];
  keywords: string[];
  contactPhone: string | null;
  contactEmail: string | null;
  refundPolicy: string | null;
  bookingPolicy: string | null;
  neverMention: string[];
  allowDiscountOffers: boolean;
  knowledgeBase: string | null;
  faq: FAQEntry[];
}

/**
 * Profile score context for AI awareness
 */
export interface ProfileScoreContext {
  percentage: number;
  status: "excellent" | "good" | "needs_work" | "poor";
  improvements: Array<{
    title: string;
    description: string;
    points: number;
    priority: "high" | "medium" | "low";
    field: string;
  }>;
  stats: {
    completedFields: number;
    totalFields: number;
    socialConnected: number;
    socialTotal: number;
  };
}

/**
 * Location context structure for system prompt injection
 */
export interface LocationContext {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  phone: string | null;
  websiteUrl: string | null;
  dna: EnhancedBusinessDNA | null;
  profileScore?: ProfileScoreContext | null;
}

/**
 * Builds the location context section for the system prompt
 */
export function buildLocationContext(locationData: LocationContext): string {
  const sections: string[] = [];

  // Location ID - CRITICAL for tool calls
  sections.push(`<location_context>
Location ID: ${locationData.id}
IMPORTANT: Always use this Location ID when calling any tool that requires a locationId parameter.
</location_context>`);

  // Business Identity
  const categoryPart =
    locationData.category !== null &&
    locationData.category !== undefined &&
    locationData.category !== ""
      ? `\nCategory: ${locationData.category}`
      : "";
  const descriptionPart =
    locationData.description !== null &&
    locationData.description !== undefined &&
    locationData.description !== ""
      ? `\nDescription: ${locationData.description}`
      : "";
  sections.push(`
<business_identity>
Business Name: ${locationData.name}${categoryPart}${descriptionPart}
</business_identity>`);

  // Contact Information
  const hasPhone =
    locationData.phone !== null &&
    locationData.phone !== undefined &&
    locationData.phone !== "";
  const hasWebsite =
    locationData.websiteUrl !== null &&
    locationData.websiteUrl !== undefined &&
    locationData.websiteUrl !== "";
  if (hasPhone || hasWebsite) {
    const phonePart = hasPhone ? `\nPhone: ${locationData.phone}` : "";
    const websitePart = hasWebsite
      ? `\nWebsite: ${locationData.websiteUrl}`
      : "";
    sections.push(`
<contact_info>${phonePart}${websitePart}
</contact_info>`);
  }

  // Brand DNA - Voice & Style
  if (locationData.dna !== null && locationData.dna !== undefined) {
    const dna = locationData.dna;
    const signaturePart =
      dna.signature !== null &&
      dna.signature !== undefined &&
      dna.signature !== ""
        ? `\nSignature: "${dna.signature}"`
        : "";

    sections.push(`
<brand_voice>
Tone: ${dna.voiceTone}
Language Style: ${dna.languageStyle}
Use Emojis: ${dna.useEmojis ? "Yes" : "No"}${signaturePart}
</brand_voice>`);

    // Business Knowledge
    const knowledgeParts: string[] = [`Business Type: ${dna.businessType}`];

    if (dna.keyServices.length > 0) {
      knowledgeParts.push(
        `\nKey Services (mention naturally when relevant):\n${dna.keyServices.map((s) => `- ${s}`).join("\n")}`,
      );
    }

    if (dna.keywords.length > 0) {
      knowledgeParts.push(
        `\nKeywords (use naturally for SEO): ${dna.keywords.join(", ")}`,
      );
    }

    const hasContactPhone =
      dna.contactPhone !== null &&
      dna.contactPhone !== undefined &&
      dna.contactPhone !== "";
    const hasContactEmail =
      dna.contactEmail !== null &&
      dna.contactEmail !== undefined &&
      dna.contactEmail !== "";
    if (hasContactPhone || hasContactEmail) {
      const contactPhonePart = hasContactPhone
        ? ` Phone: ${dna.contactPhone}`
        : "";
      const contactEmailPart = hasContactEmail
        ? ` Email: ${dna.contactEmail}`
        : "";
      knowledgeParts.push(
        `\nEmergency Contact:${contactPhonePart}${contactEmailPart}`,
      );
    }

    const hasRefundPolicy =
      dna.refundPolicy !== null &&
      dna.refundPolicy !== undefined &&
      dna.refundPolicy !== "";
    const hasBookingPolicy =
      dna.bookingPolicy !== null &&
      dna.bookingPolicy !== undefined &&
      dna.bookingPolicy !== "";
    if (hasRefundPolicy || hasBookingPolicy) {
      const refundPart = hasRefundPolicy
        ? `\n- Refund: ${dna.refundPolicy}`
        : "";
      const bookingPart = hasBookingPolicy
        ? `\n- Booking: ${dna.bookingPolicy}`
        : "";
      knowledgeParts.push(`\nPolicies:${refundPart}${bookingPart}`);
    }

    sections.push(`
<business_knowledge>
${knowledgeParts.join("")}
</business_knowledge>`);

    // Rules & Restrictions
    const rules: string[] = [];
    if (dna.neverMention.length > 0) {
      rules.push(`NEVER MENTION: ${dna.neverMention.join(", ")}`);
    }
    rules.push(
      `Can offer discounts: ${dna.allowDiscountOffers ? "Yes" : "No"}`,
    );

    sections.push(`
<business_rules>
${rules.join("\n")}
</business_rules>`);

    // FAQ Knowledge Base (compact format)
    if (dna.faq.length > 0) {
      const faqText = dna.faq
        .map((entry, i) => {
          const categoryPart =
            entry.category !== null &&
            entry.category !== undefined &&
            entry.category !== ""
              ? ` [${entry.category}]`
              : "";
          return `${i + 1}. Q: ${entry.question}\n   A: ${entry.answer}${categoryPart}`;
        })
        .join("\n");

      sections.push(`
<knowledge_base>
FAQ (use to answer customer questions):

${faqText}
</knowledge_base>`);
    }

    // Extended Knowledge
    const hasKnowledgeBase =
      dna.knowledgeBase !== null &&
      dna.knowledgeBase !== undefined &&
      dna.knowledgeBase !== "";
    if (hasKnowledgeBase) {
      sections.push(`
<extended_knowledge>
${dna.knowledgeBase}
</extended_knowledge>`);
    }
  }

  // Profile Score & Improvements (for AI awareness)
  if (
    locationData.profileScore !== null &&
    locationData.profileScore !== undefined
  ) {
    const score = locationData.profileScore;
    const statusLabels = {
      excellent: "Excellent ✓",
      good: "Good",
      needs_work: "Needs Work ⚠",
      poor: "Poor ⚠",
    };

    let profileSection = `
<profile_health>
Profile Score: ${score.percentage}% (${statusLabels[score.status]})
Completed Sections: ${score.stats.completedFields}/${score.stats.totalFields}
Social Profiles Connected: ${score.stats.socialConnected}/${score.stats.socialTotal}`;

    if (score.improvements.length > 0) {
      profileSection += `

Priority Improvements (proactively suggest these when relevant):`;
      score.improvements.slice(0, 5).forEach((imp, i) => {
        profileSection += `
${i + 1}. [${imp.priority.toUpperCase()}] ${imp.title} (+${imp.points} points)
   → ${imp.description}
   → Field: ${imp.field}`;
      });
    }

    profileSection += `
</profile_health>`;
    sections.push(profileSection);
  }

  return sections.join("\n");
}

/**
 * Builds minimal location context (for modes that don't need full DNA)
 */
export function buildMinimalLocationContext(
  locationData: LocationContext,
): string {
  return `<location_context>
Location ID: ${locationData.id}
Business Name: ${locationData.name}
IMPORTANT: Always use this Location ID for tool calls.
</location_context>`;
}

// =============================================================================
// MEMORY CONTEXT
// =============================================================================

import {
  loadMemoryContext,
  buildMemorySection,
  type MemoryInjectionOptions,
} from "../memory/memory-injector";

/**
 * Build memory context section for the system prompt
 *
 * This injects AI memories (preferences, patterns, insights) into the prompt
 * to enable personalized, context-aware responses.
 */
export async function buildMemoryContextSection(
  locationId: string,
  options?: MemoryInjectionOptions,
): Promise<string> {
  const context = await loadMemoryContext(locationId, {
    includePreferences: true,
    includePatterns: true,
    includeInsights: true,
    includeDecisions: false, // Usually not needed in prompts
    includeRelevant: Boolean(options?.userMessage),
    userMessage: options?.userMessage,
    maxPerSection: options?.maxPerSection ?? 5,
    language: options?.language ?? "en",
  });

  return buildMemorySection(context, {
    language: options?.language ?? "en",
    includeHeader: true,
  });
}

/**
 * Combined context builder that includes both location and memory context
 */
export async function buildFullContext(
  locationData: LocationContext,
  memoryOptions?: MemoryInjectionOptions,
): Promise<string> {
  const sections: string[] = [];

  // Add location context
  sections.push(buildLocationContext(locationData));

  // Add memory context if location has an ID
  if (locationData.id) {
    const memorySection = await buildMemoryContextSection(
      locationData.id,
      memoryOptions,
    );
    if (memorySection) {
      sections.push(memorySection);
    }
  }

  return sections.join("\n\n");
}
