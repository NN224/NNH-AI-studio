/**
 * NNH AI Studio - Semantic Router
 *
 * Fast intent-based routing using embeddings.
 * Routes user messages to specialized agents WITHOUT calling the LLM.
 *
 * Flow:
 * 1. User sends message
 * 2. Generate embedding for message (~50ms)
 * 3. Compare with pre-computed intent embeddings
 * 4. Route to highest-matching agent
 * 5. Agent processes with focused tools (~800 tokens vs ~2,600)
 */

import { generateEmbedding, cosineSimilarity } from "./embeddings";
import { logError, logWarn } from "@/lib/logger";

// =============================================================================
// TYPES
// =============================================================================

export type AgentType =
  | "overview"
  | "reviews"
  | "posts"
  | "insights"
  | "profile"
  | "knowledge-base";

export interface RouteResult {
  agent: AgentType;
  confidence: number;
  scores: Record<AgentType, number>;
  reasoning: string;
}

export interface IntentExample {
  text: string;
  embedding?: number[];
}

export interface IntentDefinition {
  agent: AgentType;
  description: string;
  examples: IntentExample[];
  keywords: string[];
  averageEmbedding?: number[];
}

// =============================================================================
// INTENT DEFINITIONS
// =============================================================================

/**
 * Intent definitions for each agent type.
 * Examples in both English and Arabic for better coverage.
 */
export const INTENT_DEFINITIONS: IntentDefinition[] = [
  {
    agent: "reviews",
    description: "Customer reviews, feedback, replies, ratings, complaints",
    examples: [
      // English
      { text: "show me the latest reviews" },
      { text: "reply to this review" },
      { text: "what are customers saying about us" },
      { text: "help me respond to negative feedback" },
      { text: "draft a reply for the 1-star review" },
      { text: "what do people complain about" },
      { text: "show unreplied reviews" },
      { text: "customer complaints analysis" },
      { text: "how can I improve my rating" },
      { text: "search reviews about service" },
      // Arabic
      { text: "شوفني الريفيوهات الجديدة" },
      { text: "رد على هاد الريفيو" },
      { text: "شو بحكوا الزباين عنا" },
      { text: "ساعدني أرد على الشكوى" },
      { text: "اكتبلي رد للريفيو السلبي" },
      { text: "شو الشكاوي الأكثر" },
      { text: "الريفيوهات اللي ما رديت عليها" },
      { text: "بدي أحسن التقييم" },
    ],
    keywords: [
      "review",
      "reviews",
      "reply",
      "respond",
      "feedback",
      "rating",
      "stars",
      "complaint",
      "complain",
      "customer",
      "negative",
      "positive",
      "unreplied",
      "ريفيو",
      "ريفيوهات",
      "رد",
      "تقييم",
      "شكوى",
      "زبون",
      "زباين",
      "نجمة",
    ],
  },
  {
    agent: "posts",
    description: "Creating content, social posts, updates, offers, events",
    examples: [
      // English
      { text: "create a new post" },
      { text: "help me write an announcement" },
      { text: "make a post about our new hours" },
      { text: "create an offer post with discount" },
      { text: "schedule a post for tomorrow" },
      { text: "what should I post about" },
      { text: "show me recent posts" },
      { text: "create event announcement" },
      { text: "write promotional content" },
      // Arabic
      { text: "اعملي بوست جديد" },
      { text: "ساعدني أكتب إعلان" },
      { text: "بوست عن ساعات العمل الجديدة" },
      { text: "اعمل عرض خصم" },
      { text: "شو أنشر اليوم" },
      { text: "شوفني البوستات الأخيرة" },
      { text: "اكتبلي محتوى ترويجي" },
    ],
    keywords: [
      "post",
      "posts",
      "create",
      "write",
      "announcement",
      "offer",
      "event",
      "schedule",
      "publish",
      "content",
      "promotion",
      "update",
      "news",
      "بوست",
      "بوستات",
      "إعلان",
      "عرض",
      "محتوى",
      "نشر",
      "خبر",
      "اعملي",
      "اعمل",
      "اكتب",
    ],
  },
  {
    agent: "insights",
    description: "Analytics, performance, trends, statistics, reports",
    examples: [
      // English
      { text: "how is my business doing" },
      { text: "show me analytics" },
      { text: "what are the trends" },
      { text: "performance report" },
      { text: "compare this month to last month" },
      { text: "what's improving" },
      { text: "where should I focus" },
      { text: "business statistics" },
      { text: "review trends analysis" },
      // Arabic
      { text: "كيف البزنس ماشي" },
      { text: "شوفني الإحصائيات" },
      { text: "شو التوجهات" },
      { text: "تقرير الأداء" },
      { text: "قارن هالشهر بالشهر اللي فات" },
      { text: "شو عم يتحسن" },
      { text: "وين لازم أركز" },
    ],
    keywords: [
      "analytics",
      "insights",
      "trend",
      "trends",
      "performance",
      "statistics",
      "report",
      "compare",
      "analysis",
      "growth",
      "decline",
      "improve",
      "doing",
      "business",
      "how",
      "metrics",
      "data",
      "إحصائيات",
      "تحليل",
      "توجه",
      "أداء",
      "تقرير",
      "نمو",
      "تحسن",
      "كيف",
      "البزنس",
      "ماشي",
    ],
  },
  {
    agent: "profile",
    description:
      "Business information, hours, description, categories, attributes",
    examples: [
      // English
      { text: "update my business description" },
      { text: "change business hours" },
      { text: "edit profile information" },
      { text: "add business attributes" },
      { text: "optimize my profile" },
      { text: "what categories should I use" },
      { text: "update contact information" },
      { text: "improve my business description" },
      // Arabic
      { text: "حدث وصف البزنس" },
      { text: "غير ساعات العمل" },
      { text: "عدل معلومات البروفايل" },
      { text: "حسن البروفايل تبعي" },
      { text: "شو الفئات اللي لازم أستخدم" },
      { text: "حدث معلومات التواصل" },
    ],
    keywords: [
      "profile",
      "description",
      "hours",
      "category",
      "categories",
      "attribute",
      "edit",
      "update",
      "information",
      "contact",
      "website",
      "phone",
      "بروفايل",
      "وصف",
      "ساعات",
      "فئة",
      "معلومات",
      "تواصل",
      "موقع",
    ],
  },
  {
    agent: "knowledge-base",
    description: "FAQs, policies, business information, questions and answers",
    examples: [
      // English
      { text: "what's our refund policy" },
      { text: "add FAQ entry" },
      { text: "search knowledge base" },
      { text: "update policy information" },
      { text: "what are our business policies" },
      { text: "add question and answer" },
      { text: "find information about returns" },
      // Arabic
      { text: "شو سياسة الاسترجاع" },
      { text: "ضيف سؤال وجواب" },
      { text: "ابحث بقاعدة المعلومات" },
      { text: "شو سياسات البزنس" },
      { text: "معلومات عن الإرجاع" },
    ],
    keywords: [
      "faq",
      "policy",
      "policies",
      "knowledge",
      "question",
      "answer",
      "refund",
      "return",
      "information",
      "rules",
      "terms",
      "سياسة",
      "سؤال",
      "جواب",
      "معلومات",
      "قواعد",
      "شروط",
      "استرجاع",
    ],
  },
  {
    agent: "overview",
    description: "General questions, greetings, dashboard, summary, navigation",
    examples: [
      // English
      { text: "hello" },
      { text: "hi" },
      { text: "good morning" },
      { text: "what's new" },
      { text: "give me a summary" },
      { text: "what should I focus on today" },
      { text: "help me" },
      { text: "what can you do" },
      { text: "overview of my business" },
      { text: "anything urgent" },
      // Arabic
      { text: "مرحبا" },
      { text: "صباح الخير" },
      { text: "شو الجديد" },
      { text: "اعطيني ملخص" },
      { text: "شو لازم أعمل اليوم" },
      { text: "ساعدني" },
      { text: "شو بتقدر تعمل" },
      { text: "نظرة عامة" },
      { text: "في شي مستعجل" },
    ],
    keywords: [
      "hello",
      "hi",
      "hey",
      "morning",
      "evening",
      "help",
      "summary",
      "overview",
      "new",
      "urgent",
      "focus",
      "today",
      "dashboard",
      "what's new",
      "whats new",
      "مرحبا",
      "صباح",
      "مساء",
      "ساعدني",
      "ملخص",
      "جديد",
      "مستعجل",
      "اليوم",
    ],
  },
];

// =============================================================================
// EMBEDDINGS CACHE (In-Memory)
// =============================================================================

interface EmbeddingsCache {
  initialized: boolean;
  intents: Map<AgentType, number[][]>; // Agent -> array of example embeddings
  averages: Map<AgentType, number[]>; // Agent -> average embedding
  lastUpdated: Date | null;
}

const embeddingsCache: EmbeddingsCache = {
  initialized: false,
  intents: new Map(),
  averages: new Map(),
  lastUpdated: null,
};

/**
 * Try to load pre-computed embeddings from JSON file.
 * This eliminates the ~10 second cold start on first request.
 */
async function loadPrecomputedEmbeddings(): Promise<boolean> {
  try {
    // Dynamic import for server-side file reading
    const fs = await import("fs");
    const path = await import("path");

    const filePath = path.join(
      process.cwd(),
      "lib",
      "ai",
      "data",
      "intent-embeddings.json",
    );

    if (!fs.existsSync(filePath)) {
      // No pre-computed embeddings file found, will generate on-the-fly
      return false;
    }

    const fileContent = fs.readFileSync(filePath, "utf-8");
    const data = JSON.parse(fileContent) as {
      version: string;
      intents: Record<
        AgentType,
        {
          examples: Array<{ text: string; embedding: number[] }>;
          averageEmbedding: number[];
        }
      >;
    };

    // Populate the cache from pre-computed data
    for (const [agentType, intentData] of Object.entries(data.intents)) {
      const agent = agentType as AgentType;

      // Store embeddings
      const embeddings = intentData.examples.map((e) => e.embedding);
      embeddingsCache.intents.set(agent, embeddings);

      // Store average embedding
      embeddingsCache.averages.set(agent, intentData.averageEmbedding);

      // Update INTENT_DEFINITIONS with embeddings
      const intentDef = INTENT_DEFINITIONS.find((i) => i.agent === agent);
      if (intentDef) {
        intentDef.averageEmbedding = intentData.averageEmbedding;
        for (
          let i = 0;
          i < intentDef.examples.length && i < intentData.examples.length;
          i++
        ) {
          intentDef.examples[i].embedding = intentData.examples[i].embedding;
        }
      }
    }

    logWarn(
      `[SemanticRouter] Loaded pre-computed embeddings (v${data.version})`,
    );
    return true;
  } catch (error) {
    logError("[SemanticRouter] Failed to load pre-computed embeddings:", error);
    return false;
  }
}

/**
 * Initialize embeddings cache by loading pre-computed embeddings or generating on-the-fly.
 * Pre-computed embeddings eliminate the ~10 second cold start on first request.
 *
 * To regenerate embeddings: npx tsx scripts/generate-intent-embeddings.ts
 */
export async function initializeIntentEmbeddings(): Promise<void> {
  if (embeddingsCache.initialized) {
    return;
  }

  // Try to load pre-computed embeddings first (instant!)
  const loaded = await loadPrecomputedEmbeddings();
  if (loaded) {
    embeddingsCache.initialized = true;
    embeddingsCache.lastUpdated = new Date();
    return;
  }

  // Fallback: Generate embeddings on-the-fly (slow, ~10-15 seconds)
  logWarn(
    "[SemanticRouter] Generating embeddings on-the-fly (this may take ~10-15 seconds)...",
  );

  for (const intent of INTENT_DEFINITIONS) {
    const embeddings: number[][] = [];

    // Generate embeddings for each example
    for (const example of intent.examples) {
      try {
        const embedding = await generateEmbedding(example.text);
        example.embedding = embedding;
        embeddings.push(embedding);
      } catch (error) {
        logError(`[SemanticRouter] Failed to embed: "${example.text}"`, error);
      }

      // Small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    // Store embeddings for this intent
    embeddingsCache.intents.set(intent.agent, embeddings);

    // Calculate average embedding for fast comparison
    if (embeddings.length > 0) {
      const avgEmbedding = calculateAverageEmbedding(embeddings);
      embeddingsCache.averages.set(intent.agent, avgEmbedding);
      intent.averageEmbedding = avgEmbedding;
    }
  }

  embeddingsCache.initialized = true;
  embeddingsCache.lastUpdated = new Date();
}

/**
 * Calculate the average of multiple embedding vectors
 */
function calculateAverageEmbedding(embeddings: number[][]): number[] {
  if (embeddings.length === 0) return [];

  const dimensions = embeddings[0].length;
  const average = new Array(dimensions).fill(0);

  for (const embedding of embeddings) {
    for (let i = 0; i < dimensions; i++) {
      average[i] += embedding[i];
    }
  }

  for (let i = 0; i < dimensions; i++) {
    average[i] /= embeddings.length;
  }

  return average;
}

// =============================================================================
// ROUTING FUNCTIONS
// =============================================================================

/**
 * Route a user message to the appropriate agent using semantic similarity.
 *
 * @param message - The user's message
 * @param currentTab - Optional current tab context (used as hint)
 * @returns RouteResult with agent type and confidence scores
 */
export async function routeMessage(
  message: string,
  currentTab?: string,
): Promise<RouteResult> {
  // Ensure cache is initialized
  if (!embeddingsCache.initialized) {
    await initializeIntentEmbeddings();
  }

  // Step 1: Quick keyword check for obvious matches
  const keywordMatch = checkKeywordMatch(message);
  if (keywordMatch) {
    return keywordMatch;
  }

  // Step 2: Generate embedding for user message
  const messageEmbedding = await generateEmbedding(message);

  // Guard: If embedding generation failed or returned empty, fallback to keyword-based routing
  if (
    messageEmbedding === null ||
    messageEmbedding === undefined ||
    messageEmbedding.length === 0
  ) {
    logWarn(
      "[SemanticRouter] Failed to generate embedding for message, using keyword fallback",
    );
    return {
      agent: "overview",
      confidence: 0.3,
      scores: {
        overview: 0.3,
        reviews: 0,
        posts: 0,
        insights: 0,
        profile: 0,
        "knowledge-base": 0,
      },
      reasoning: "Embedding generation failed, defaulting to overview",
    };
  }

  // Step 3: Calculate similarity with each intent
  const scores: Record<AgentType, number> = {
    overview: 0,
    reviews: 0,
    posts: 0,
    insights: 0,
    profile: 0,
    "knowledge-base": 0,
  };

  for (const [agent, avgEmbedding] of embeddingsCache.averages) {
    // Validate dimensions match before calculating similarity
    if (
      avgEmbedding === null ||
      avgEmbedding === undefined ||
      avgEmbedding.length === 0 ||
      messageEmbedding.length !== avgEmbedding.length
    ) {
      logWarn(
        `[SemanticRouter] Dimension mismatch for agent ${agent}: message=${messageEmbedding.length}, cached=${avgEmbedding?.length ?? 0}`,
      );
      scores[agent] = 0;
      continue;
    }

    const similarity = cosineSimilarity(messageEmbedding, avgEmbedding);
    scores[agent] = similarity;
  }

  // Step 4: Find best match
  let bestAgent: AgentType = "overview";
  let bestScore = 0;

  for (const [agent, score] of Object.entries(scores) as [
    AgentType,
    number,
  ][]) {
    if (score > bestScore) {
      bestScore = score;
      bestAgent = agent;
    }
  }

  // Step 5: Apply tab context boost (if user is already in a tab, slight preference)
  if (
    currentTab !== undefined &&
    currentTab !== "" &&
    scores[currentTab as AgentType] !== undefined
  ) {
    const tabBoost = 0.05; // 5% boost for current tab
    scores[currentTab as AgentType] += tabBoost;

    // Recalculate best after boost
    for (const [agent, score] of Object.entries(scores) as [
      AgentType,
      number,
    ][]) {
      if (score > bestScore) {
        bestScore = score;
        bestAgent = agent;
      }
    }
  }

  // Step 6: Fallback to overview if confidence is too low
  const CONFIDENCE_THRESHOLD = 0.65;
  if (bestScore < CONFIDENCE_THRESHOLD) {
    bestAgent = "overview";
    bestScore = scores.overview;
  }

  return {
    agent: bestAgent,
    confidence: bestScore,
    scores,
    reasoning: generateReasoning(message, bestAgent, bestScore),
  };
}

/**
 * Fast keyword-based matching for obvious intents.
 * Returns early if a clear match is found.
 */
function checkKeywordMatch(message: string): RouteResult | null {
  const lowerMessage = message.toLowerCase();
  const scores: Record<AgentType, number> = {
    overview: 0,
    reviews: 0,
    posts: 0,
    insights: 0,
    profile: 0,
    "knowledge-base": 0,
  };

  // Count keyword matches for each intent
  // Track both match count and matched keywords for debugging
  const matchDetails: Record<AgentType, { count: number; keywords: string[] }> =
    {
      overview: { count: 0, keywords: [] },
      reviews: { count: 0, keywords: [] },
      posts: { count: 0, keywords: [] },
      insights: { count: 0, keywords: [] },
      profile: { count: 0, keywords: [] },
      "knowledge-base": { count: 0, keywords: [] },
    };

  for (const intent of INTENT_DEFINITIONS) {
    for (const keyword of intent.keywords) {
      if (lowerMessage.includes(keyword.toLowerCase())) {
        matchDetails[intent.agent].count++;
        matchDetails[intent.agent].keywords.push(keyword);
      }
    }
    // Use raw match count for comparison (not normalized)
    // This ensures 1 match always beats 0 matches regardless of keyword list size
    scores[intent.agent] = matchDetails[intent.agent].count;
  }

  // Find best keyword match (highest raw count)
  let bestAgent: AgentType = "overview";
  let bestCount = 0;

  for (const [agent, score] of Object.entries(scores) as [
    AgentType,
    number,
  ][]) {
    if (score > bestCount) {
      bestCount = score;
      bestAgent = agent;
    }
  }

  // Return if we have at least 1 keyword match
  if (bestCount >= 1) {
    // Calculate confidence based on match count
    // 1 match = 0.80, 2 matches = 0.87, 3+ matches = 0.90+
    const confidence = Math.min(0.95, 0.75 + bestCount * 0.05);

    return {
      agent: bestAgent,
      confidence,
      scores,
      reasoning: `Keyword match for ${bestAgent}: ${matchDetails[bestAgent].keywords.join(", ")}`,
    };
  }

  return null;
}

/**
 * Generate human-readable reasoning for the routing decision
 */
function generateReasoning(
  message: string,
  agent: AgentType,
  confidence: number,
): string {
  const confidenceLevel =
    confidence > 0.85 ? "high" : confidence > 0.7 ? "medium" : "low";

  const agentDescriptions: Record<AgentType, string> = {
    overview: "general inquiry or greeting",
    reviews: "customer feedback or review management",
    posts: "content creation or social media",
    insights: "analytics or business performance",
    profile: "business information management",
    "knowledge-base": "FAQ or policy information",
  };

  return `${confidenceLevel} confidence match for ${agentDescriptions[agent]}`;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Check if the embeddings cache is ready
 */
export function isCacheReady(): boolean {
  return embeddingsCache.initialized;
}

/**
 * Get cache statistics
 */
export function getCacheStats(): {
  initialized: boolean;
  intentCount: number;
  lastUpdated: Date | null;
} {
  return {
    initialized: embeddingsCache.initialized,
    intentCount: embeddingsCache.intents.size,
    lastUpdated: embeddingsCache.lastUpdated,
  };
}

/**
 * Force refresh of embeddings cache
 */
export async function refreshCache(): Promise<void> {
  embeddingsCache.initialized = false;
  embeddingsCache.intents.clear();
  embeddingsCache.averages.clear();
  await initializeIntentEmbeddings();
}

/**
 * Get the intent definitions (for debugging/admin)
 */
export function getIntentDefinitions(): IntentDefinition[] {
  return INTENT_DEFINITIONS;
}

// =============================================================================
// TAB-TO-AGENT MAPPING
// =============================================================================

/**
 * Map UI tab names to agent types
 */
export const TAB_TO_AGENT: Record<string, AgentType> = {
  overview: "overview",
  reviews: "reviews",
  posts: "posts",
  insights: "insights",
  analytics: "insights",
  profile: "profile",
  "brand-dna": "profile",
  "knowledge-base": "knowledge-base",
  kb: "knowledge-base",
  faq: "knowledge-base",
  hours: "profile",
  media: "overview", // Media goes to overview for now
  attributes: "profile",
  settings: "overview",
};

/**
 * Get agent type from tab name
 */
export function getAgentFromTab(tabName: string): AgentType {
  return TAB_TO_AGENT[tabName.toLowerCase()] || "overview";
}

// =============================================================================
// SHARED CONTEXT FOR AGENT TRANSITIONS
// =============================================================================

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface SharedContext {
  /** Last 2-3 messages for continuity */
  recentMessages: ChatMessage[];
  /** Previous agent (if switching) */
  previousAgent?: AgentType;
  /** Topic being discussed */
  currentTopic?: string;
  /** Any entities mentioned (review IDs, post IDs, etc.) */
  mentionedEntities?: {
    type: string;
    id: string;
    name?: string;
  }[];
}

/**
 * Build shared context from chat history for agent transitions.
 * This ensures the new agent knows what was being discussed.
 */
export function buildSharedContext(
  chatHistory: ChatMessage[],
  previousAgent?: AgentType,
  maxMessages: number = 3,
): SharedContext {
  // Get last N messages
  const recentMessages = chatHistory.slice(-maxMessages);

  // Extract topic from recent messages
  const lastUserMessage = recentMessages.filter((m) => m.role === "user").pop();

  return {
    recentMessages,
    previousAgent,
    currentTopic: lastUserMessage?.content.slice(0, 100),
  };
}

/**
 * Format shared context for injection into system prompt.
 * This helps the new agent understand the conversation flow.
 */
export function formatSharedContextForPrompt(context: SharedContext): string {
  if (context.recentMessages.length === 0) {
    return "";
  }

  const messagesText = context.recentMessages
    .map(
      (m) =>
        `${m.role === "user" ? "User" : "Assistant"}: ${m.content.slice(0, 200)}${m.content.length > 200 ? "..." : ""}`,
    )
    .join("\n");

  let contextPrompt = `\n<conversation_context>
**Recent conversation:**
${messagesText}
</conversation_context>`;

  if (context.previousAgent) {
    contextPrompt += `\n\n**Note:** User was previously talking to ${context.previousAgent} agent. Maintain conversation continuity.`;
  }

  return contextPrompt;
}

// =============================================================================
// CLARIFICATION FOR LOW CONFIDENCE
// =============================================================================

export interface ClarificationSuggestion {
  needsClarification: boolean;
  suggestedAgent: AgentType;
  alternativeAgents: AgentType[];
  clarificationPrompt?: string;
}

/**
 * Generate clarification suggestions when routing confidence is low.
 * Instead of guessing, ask the user what they meant.
 */
export function generateClarification(
  route: RouteResult,
): ClarificationSuggestion {
  const CLARIFICATION_THRESHOLD = 0.65;
  const CLOSE_SCORE_THRESHOLD = 0.1; // If top 2 are within 10%, ask for clarification

  // Sort scores to find top alternatives
  const sortedScores = Object.entries(route.scores).sort(
    ([, a], [, b]) => b - a,
  ) as [AgentType, number][];

  const topAgent = sortedScores[0];
  const secondAgent = sortedScores[1];

  // Check if we need clarification
  const needsClarification =
    route.confidence < CLARIFICATION_THRESHOLD ||
    (secondAgent !== undefined &&
      Math.abs(topAgent[1] - secondAgent[1]) < CLOSE_SCORE_THRESHOLD);

  if (!needsClarification) {
    return {
      needsClarification: false,
      suggestedAgent: route.agent,
      alternativeAgents: [],
    };
  }

  // Get alternative agents (top 3 excluding the suggested one)
  const alternatives = sortedScores
    .slice(1, 3)
    .filter(([, score]) => score > 0.4)
    .map(([agent]) => agent);

  // Generate clarification prompt based on alternatives
  const clarificationPrompt = generateClarificationPrompt(
    route.agent,
    alternatives,
  );

  return {
    needsClarification: true,
    suggestedAgent: route.agent,
    alternativeAgents: alternatives,
    clarificationPrompt,
  };
}

/**
 * Generate a user-friendly clarification prompt
 */
function generateClarificationPrompt(
  suggested: AgentType,
  alternatives: AgentType[],
): string {
  const agentDescriptions: Record<AgentType, { en: string; ar: string }> = {
    overview: {
      en: "general business overview",
      ar: "نظرة عامة على البزنس",
    },
    reviews: {
      en: "customer reviews and feedback",
      ar: "ريفيوهات وآراء الزباين",
    },
    posts: {
      en: "creating social media posts",
      ar: "إنشاء بوستات",
    },
    insights: {
      en: "business analytics and trends",
      ar: "تحليلات وإحصائيات",
    },
    profile: {
      en: "business profile information",
      ar: "معلومات البروفايل",
    },
    "knowledge-base": {
      en: "FAQs and business policies",
      ar: "الأسئلة الشائعة والسياسات",
    },
  };

  if (alternatives.length === 0) {
    return `I'm not quite sure what you're looking for. Did you mean something about ${agentDescriptions[suggested].en}?`;
  }

  const alternativesList = alternatives
    .map((a) => agentDescriptions[a].en)
    .join(" or ");

  return `I want to make sure I help you with the right thing. Are you asking about:
1. ${agentDescriptions[suggested].en}
2. ${alternativesList}

Please let me know so I can assist you better!`;
}

// =============================================================================
// INTEGRATION HELPER
// =============================================================================

/**
 * Smart routing that combines semantic similarity with tab context.
 *
 * Use this in your chat route:
 * ```typescript
 * const route = await smartRoute(userMessage, activeTab);
 * const agent = loadAgent(route.agent);
 * ```
 */
export async function smartRoute(
  message: string,
  currentTab?: string,
  options?: {
    preferCurrentTab?: boolean; // If true, give more weight to current tab
    minConfidence?: number; // Minimum confidence to route away from overview
    chatHistory?: ChatMessage[]; // For shared context
  },
): Promise<
  RouteResult & {
    clarification?: ClarificationSuggestion;
    sharedContext?: SharedContext;
  }
> {
  const {
    preferCurrentTab = false,
    minConfidence = 0.65,
    chatHistory,
  } = options || {};

  // Get semantic route
  const route = await routeMessage(message, currentTab);

  // Build shared context if history provided
  const sharedContext =
    chatHistory !== undefined && chatHistory !== null
      ? buildSharedContext(
          chatHistory,
          getAgentFromTab(currentTab ?? "overview"),
        )
      : undefined;

  // Check if clarification is needed
  const clarification = generateClarification(route);

  // If user is in a specific tab and we prefer it, adjust routing
  if (
    preferCurrentTab &&
    currentTab !== undefined &&
    currentTab !== "" &&
    currentTab !== "overview"
  ) {
    const tabAgent = getAgentFromTab(currentTab);

    // If the semantic route confidence is not significantly higher than tab context,
    // prefer the current tab agent
    if (route.confidence < 0.8 && route.scores[tabAgent] > 0.5) {
      return {
        ...route,
        agent: tabAgent,
        confidence: route.scores[tabAgent],
        reasoning: `Preferring current tab (${tabAgent}) over ${route.agent}`,
        clarification,
        sharedContext,
      };
    }
  }

  // Apply minimum confidence threshold
  if (route.confidence < minConfidence && route.agent !== "overview") {
    return {
      ...route,
      agent: "overview",
      reasoning: `Confidence too low (${(route.confidence * 100).toFixed(1)}%), falling back to overview`,
      clarification,
      sharedContext,
    };
  }

  return {
    ...route,
    clarification,
    sharedContext,
  };
}
