// app/data/posting-plan-source.ts
// Data Access Layer for the "4-week posting plan" report: the profile, Business DNA and
// knowledge base (as the chat's location context reads them), the last published posts and the
// Performance tab's top search terms. Search terms are optional: when Google has none or the
// call fails, the plan is made without them.
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { businessDna, knowledgeBase } from "@/lib/db/schema";
import { logger } from "@/lib/logger";
import { getLocation } from "@/app/data/locations";
import { getLocationPosts } from "@/app/data/posts";
import { loadSearchTerms } from "@/app/data/audit-report-facts";
import {
  POSTING_PLAN_LIMITS,
  type PlanPromptInput,
} from "@/lib/assistant/reports/posting-plan";

/** Same cap as the chat's location context. */
const KNOWLEDGE_ENTRIES = 20;

async function loadDna(locationId: string) {
  const [dna] = await db
    .select({
      businessType: businessDna.businessType,
      keyServices: businessDna.keyServices,
      neverMention: businessDna.neverMention,
      useEmojis: businessDna.useEmojis,
      knowledgeText: businessDna.knowledgeBase,
    })
    .from(businessDna)
    .where(eq(businessDna.locationId, locationId))
    .limit(1);
  return dna ?? null;
}

function loadKnowledge(
  locationId: string,
): Promise<{ question: string; answer: string }[]> {
  return db
    .select({ question: knowledgeBase.question, answer: knowledgeBase.answer })
    .from(knowledgeBase)
    .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
    .where(eq(businessDna.locationId, locationId))
    .orderBy(desc(knowledgeBase.usageCount))
    .limit(KNOWLEDGE_ENTRIES);
}

async function recentPublishedPosts(locationId: string): Promise<string[]> {
  const posts = await getLocationPosts(locationId);
  return posts
    .filter((post) => post.publishedAt !== null && post.summary.trim() !== "")
    .slice(0, POSTING_PLAN_LIMITS.recentPosts)
    .map((post) => post.summary.trim());
}

/** Null when the location is not the signed-in user's. */
export async function getPostingPlanSource(
  locationId: string,
): Promise<PlanPromptInput | null> {
  const location = await getLocation(locationId);
  if (location === null) return null;

  const [dna, knowledge, recentPosts, terms] = await Promise.all([
    loadDna(locationId),
    loadKnowledge(locationId),
    recentPublishedPosts(locationId),
    loadSearchTerms(location).catch((error: unknown) => {
      logger.warn({
        action: "postingPlanSource",
        source: "search_terms",
        locationId,
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }),
  ]);

  return {
    businessName: location.locationName,
    category: location.primaryCategory,
    businessType: dna?.businessType ?? null,
    description: location.description,
    keyServices: dna?.keyServices ?? [],
    knowledge,
    knowledgeText: dna?.knowledgeText ?? null,
    recentPosts,
    searchTerms: (terms ?? []).map((term) => term.keyword),
    neverMention: dna?.neverMention ?? [],
    // The post writer avoids emojis only when the DNA says so; without DNA it sets no rule.
    allowEmojis: dna?.useEmojis ?? true,
  };
}
