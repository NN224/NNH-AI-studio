/**
 * NNH AI Studio - Tools Registry
 *
 * Based on Cursor's tool pattern:
 * - Clear descriptions
 * - Required vs optional parameters
 * - Explanation parameter for logging
 *
 * Tools organized by domain/agent responsibility
 */

import { z } from "zod";

// =============================================================================
// TOOL TYPES
// =============================================================================

export interface ToolDefinition {
  name: string;
  description: string;
  category: "data" | "action" | "navigation";
  requiresApproval: boolean;
  parameters: z.ZodObject<z.ZodRawShape>;
}

// =============================================================================
// OVERVIEW AGENT TOOLS (5 tools)
// =============================================================================

export const overviewTools: Record<string, ToolDefinition> = {
  get_activity_summary: {
    name: "get_activity_summary",
    description: `Get comprehensive business activity summary.
Use this at START of conversations or when user asks "what's new?" / "كيف البزنس؟"
Returns: new reviews count, rating, pending actions, insights, greeting.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid().describe("The location UUID"),
      explanation: z.string().optional().describe("Why this tool is being called"),
    }),
  },

  get_urgent_alerts: {
    name: "get_urgent_alerts",
    description: `Get items needing immediate attention.
Use when user asks about problems or to proactively warn about issues.
Returns: negative reviews, unreplied reviews >24h, trending issues.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      explanation: z.string().optional(),
    }),
  },

  get_business_stats: {
    name: "get_business_stats",
    description: `Get high-level business statistics.
Use for performance metrics or rating questions.
Returns: total reviews, average rating, trends.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      explanation: z.string().optional(),
    }),
  },

  get_business_insights: {
    name: "get_business_insights",
    description: `Get comprehensive insights with recommendations.
Use for "شو لازم أحسن؟" / "give me advice" / "how to improve?"
Returns: strengths, weaknesses, trends, action items.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      period: z.enum(["week", "month", "quarter"]).default("month"),
      explanation: z.string().optional(),
    }),
  },

  navigate_to_tab: {
    name: "navigate_to_tab",
    description: `Direct user to a specialized tab for their request.
Use when user's request is outside Overview scope.
Examples: "reply to review" → Reviews tab, "create post" → Posts tab.`,
    category: "navigation",
    requiresApproval: false,
    parameters: z.object({
      targetTab: z.enum(["reviews", "posts", "insights", "profile", "knowledge-base", "media"]),
      reason: z.string().describe("Why redirecting to this tab"),
      suggestedAction: z.string().optional().describe("What user should do there"),
    }),
  },
};

// =============================================================================
// REVIEWS AGENT TOOLS (5 tools)
// =============================================================================

export const reviewsTools: Record<string, ToolDefinition> = {
  get_recent_reviews: {
    name: "get_recent_reviews",
    description: `Fetch recent customer reviews.
Use when user asks about feedback, reviews, or customer sentiment.
Returns: last 10 reviews with rating, comment, reply status.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      limit: z.number().min(1).max(20).default(10),
      filter: z.enum(["all", "unreplied", "negative", "positive"]).optional(),
      explanation: z.string().optional(),
    }),
  },

  get_pending_replies: {
    name: "get_pending_replies",
    description: `Get reviews waiting for replies, prioritized.
Use when user asks "what should I reply to?" / "شو لازم أرد؟"
Returns: prioritized list (negative first, then by age).`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      limit: z.number().min(1).max(20).default(10),
      explanation: z.string().optional(),
    }),
  },

  generate_reply_with_dna: {
    name: "generate_reply_with_dna",
    description: `Generate a reply respecting Business DNA.
Use when user wants to reply to a specific review.
Respects: tone, emoji usage, never-mention items, discount policy.
Returns: generated reply for approval.`,
    category: "action",
    requiresApproval: false, // Generation doesn't need approval, posting does
    parameters: z.object({
      reviewId: z.string().uuid(),
      customTone: z.enum(["friendly", "formal", "empathetic", "professional"]).optional(),
      includeDiscount: z.boolean().default(false),
      explanation: z.string().optional(),
    }),
  },

  post_reply_to_google: {
    name: "post_reply_to_google",
    description: `Post a reply to Google Business Profile.
⚠️ REQUIRES USER APPROVAL before execution.
Use AFTER user approves a generated reply.`,
    category: "action",
    requiresApproval: true,
    parameters: z.object({
      reviewId: z.string().uuid(),
      replyText: z.string().min(1).max(4096),
      explanation: z.string().optional(),
    }),
  },

  search_reviews_semantically: {
    name: "search_reviews_semantically",
    description: `Search reviews by meaning, not just keywords.
Use for "what do customers say about X?" / "شو بحكوا عن X؟"
Uses AI embeddings for conceptual matching.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      query: z.string().min(3).max(500),
      limit: z.number().min(1).max(20).default(10),
      minSimilarity: z.number().min(0).max(1).default(0.5),
      explanation: z.string().optional(),
    }),
  },
};

// =============================================================================
// POSTS AGENT TOOLS (4 tools)
// =============================================================================

export const postsTools: Record<string, ToolDefinition> = {
  get_recent_posts: {
    name: "get_recent_posts",
    description: `Fetch recent Google Business posts.
Use to show user their published content.
Returns: posts with content, type, status, engagement.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      limit: z.number().min(1).max(20).default(10),
      state: z.enum(["all", "live", "scheduled", "expired"]).optional(),
      explanation: z.string().optional(),
    }),
  },

  generate_post_content: {
    name: "generate_post_content",
    description: `Generate post content respecting Business DNA.
Use when user wants to create a new post.
Returns: generated content for the specified post type.`,
    category: "action",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      postType: z.enum(["STANDARD", "EVENT", "OFFER"]),
      topic: z.string().describe("What the post should be about"),
      tone: z.enum(["professional", "friendly", "urgent", "promotional", "casual"]).default("friendly"),
      explanation: z.string().optional(),
    }),
  },

  create_post: {
    name: "create_post",
    description: `Create and publish a Google Business post.
⚠️ REQUIRES USER APPROVAL before publishing.
Use after user approves generated content.`,
    category: "action",
    requiresApproval: true,
    parameters: z.object({
      locationId: z.string().uuid(),
      content: z.string().max(1500),
      postType: z.enum(["STANDARD", "EVENT", "OFFER"]),
      callToAction: z.enum(["BOOK", "ORDER", "LEARN_MORE", "SIGN_UP", "CALL"]).optional(),
      // Event-specific
      eventTitle: z.string().optional(),
      eventStartDate: z.string().optional(),
      eventEndDate: z.string().optional(),
      // Offer-specific
      couponCode: z.string().optional(),
      offerTerms: z.string().optional(),
      explanation: z.string().optional(),
    }),
  },

  improve_post: {
    name: "improve_post",
    description: `Improve existing post content.
Use when user wants to enhance or rewrite a post.
Returns: improved version with explanation of changes.`,
    category: "action",
    requiresApproval: false,
    parameters: z.object({
      originalContent: z.string(),
      improvementGoal: z.enum(["more_engaging", "more_professional", "add_cta", "shorten", "localize"]),
      explanation: z.string().optional(),
    }),
  },
};

// =============================================================================
// INSIGHTS AGENT TOOLS (3 tools)
// =============================================================================

export const insightsTools: Record<string, ToolDefinition> = {
  get_business_insights: {
    name: "get_business_insights",
    description: `Get comprehensive business insights.
Same as Overview but with more detail for analytics tab.
Returns: strengths, weaknesses, trends, recommendations.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      period: z.enum(["week", "month", "quarter"]),
      explanation: z.string().optional(),
    }),
  },

  analyze_review_patterns: {
    name: "analyze_review_patterns",
    description: `Deep analysis of review patterns and themes.
Use for trend analysis and identifying recurring issues.
Returns: common themes, sentiment breakdown, keyword analysis.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      days: z.number().min(7).max(365).default(30),
      focusArea: z.enum(["all", "complaints", "praise", "service", "product"]).optional(),
      explanation: z.string().optional(),
    }),
  },

  get_performance_trends: {
    name: "get_performance_trends",
    description: `Get performance trends over time.
Use for "how am I doing compared to last month?"
Returns: rating trends, volume trends, response rate trends.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      metric: z.enum(["rating", "volume", "response_rate", "sentiment"]),
      comparePeriod: z.enum(["week", "month", "quarter"]),
      explanation: z.string().optional(),
    }),
  },
};

// =============================================================================
// KNOWLEDGE BASE AGENT TOOLS (3 tools)
// =============================================================================

export const knowledgeBaseTools: Record<string, ToolDefinition> = {
  search_knowledge_base: {
    name: "search_knowledge_base",
    description: `Search FAQ and business knowledge semantically.
Use for policy questions, hours, services, pricing.
Returns: matching FAQ entries with answers.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      query: z.string().min(3).max(500),
      limit: z.number().min(1).max(10).default(5),
      explanation: z.string().optional(),
    }),
  },

  add_kb_entry: {
    name: "add_kb_entry",
    description: `Add new FAQ entry to knowledge base.
⚠️ REQUIRES USER APPROVAL.
Use when user wants to add new business information.`,
    category: "action",
    requiresApproval: true,
    parameters: z.object({
      locationId: z.string().uuid(),
      question: z.string().min(5),
      answer: z.string().min(10),
      category: z.enum(["policies", "services", "hours", "pricing", "general"]),
      explanation: z.string().optional(),
    }),
  },

  update_kb_entry: {
    name: "update_kb_entry",
    description: `Update existing FAQ entry.
⚠️ REQUIRES USER APPROVAL.
Use when user wants to modify business information.`,
    category: "action",
    requiresApproval: true,
    parameters: z.object({
      entryId: z.string().uuid(),
      question: z.string().min(5).optional(),
      answer: z.string().min(10).optional(),
      explanation: z.string().optional(),
    }),
  },
};

// =============================================================================
// PROFILE AGENT TOOLS (3 tools)
// =============================================================================

export const profileTools: Record<string, ToolDefinition> = {
  get_profile_info: {
    name: "get_profile_info",
    description: `Get current business profile information.
Use to show user their profile status.
Returns: name, description, hours, website, categories.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      explanation: z.string().optional(),
    }),
  },

  update_profile: {
    name: "update_profile",
    description: `Update business profile information.
⚠️ REQUIRES USER APPROVAL.
Changes sync to Google in background.`,
    category: "action",
    requiresApproval: true,
    parameters: z.object({
      locationId: z.string().uuid(),
      description: z.string().max(750).optional(),
      websiteUrl: z.string().url().optional(),
      regularHours: z.any().optional(), // Complex hours object
      explanation: z.string().optional(),
    }),
  },

  suggest_improvements: {
    name: "suggest_improvements",
    description: `Analyze profile and suggest improvements.
Use for "how can I improve my profile?"
Returns: specific suggestions with impact level.`,
    category: "data",
    requiresApproval: false,
    parameters: z.object({
      locationId: z.string().uuid(),
      focusArea: z.enum(["description", "photos", "hours", "all"]).default("all"),
      explanation: z.string().optional(),
    }),
  },
};

// =============================================================================
// TOOLS BY AGENT
// =============================================================================

export const TOOLS_BY_AGENT = {
  overview: overviewTools,
  reviews: reviewsTools,
  posts: postsTools,
  insights: insightsTools,
  "knowledge-base": knowledgeBaseTools,
  profile: profileTools,
} as const;

// =============================================================================
// HELPER: Get tools for agent
// =============================================================================

export function getToolsForAgent(agentType: keyof typeof TOOLS_BY_AGENT): ToolDefinition[] {
  return Object.values(TOOLS_BY_AGENT[agentType]);
}

export function getToolNames(agentType: keyof typeof TOOLS_BY_AGENT): string[] {
  return Object.keys(TOOLS_BY_AGENT[agentType]);
}
