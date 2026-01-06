/**
 * NNH AI Studio - Agent Architecture
 *
 * Based on patterns from:
 * - Cursor: Tool structure with clear descriptions
 * - Manus: Single tool per iteration loop
 * - v0: Specialized agents for complex tasks
 * - Replit: Structured prompts (identity, capabilities, rules)
 *
 * Architecture Overview:
 * ┌─────────────────────────────────────────────────────────────┐
 * │                    Agent Router                              │
 * │         Routes requests to specialized agents                │
 * └──────────────────────────┬──────────────────────────────────┘
 *                            │
 *         ┌──────────────────┼──────────────────┐
 *         ▼                  ▼                  ▼
 * ┌───────────────┐  ┌───────────────┐  ┌───────────────┐
 * │OverviewAgent  │  │ ReviewsAgent  │  │  PostsAgent   │
 * │  5 tools      │  │   5 tools     │  │   4 tools     │
 * │  ~800 tokens  │  │  ~900 tokens  │  │  ~700 tokens  │
 * └───────────────┘  └───────────────┘  └───────────────┘
 *         │                  │                  │
 *         ▼                  ▼                  ▼
 * ┌───────────────┐  ┌───────────────┐  ┌───────────────┐
 * │InsightsAgent  │  │ ProfileAgent  │  │   KBAgent     │
 * │  3 tools      │  │   3 tools     │  │   3 tools     │
 * │  ~600 tokens  │  │  ~500 tokens  │  │  ~500 tokens  │
 * └───────────────┘  └───────────────┘  └───────────────┘
 */

// =============================================================================
// TYPES
// =============================================================================

export type AgentType =
  | "overview"      // Dashboard overview - orchestrator
  | "reviews"       // Review management
  | "posts"         // Post creation & management
  | "insights"      // Analytics & recommendations
  | "profile"       // Business profile management
  | "knowledge-base"; // FAQ & knowledge management

export type TabContext =
  | "overview"
  | "reviews"
  | "posts"
  | "insights"
  | "profile"
  | "media"
  | "knowledge-base"
  | "brand-dna";

export interface AgentConfig {
  id: AgentType;
  name: string;
  description: string;
  tools: string[];
  maxTokens: number;
  temperature: number;
}

export interface AgentLoopState {
  iteration: number;
  maxIterations: number;
  lastToolUsed: string | null;
  status: "analyzing" | "executing" | "waiting" | "complete" | "error";
}

// =============================================================================
// AGENT CONFIGURATIONS
// =============================================================================

export const AGENT_CONFIGS: Record<AgentType, AgentConfig> = {
  overview: {
    id: "overview",
    name: "Business Overview Agent",
    description: "Provides comprehensive business summaries and routes to specialists",
    tools: [
      "get_activity_summary",
      "get_urgent_alerts",
      "get_business_stats",
      "get_business_insights",
      "navigate_to_tab",
    ],
    maxTokens: 1024,
    temperature: 0.7,
  },

  reviews: {
    id: "reviews",
    name: "Reviews Expert Agent",
    description: "Manages customer reviews and generates DNA-aware replies",
    tools: [
      "get_recent_reviews",
      "get_pending_replies",
      "generate_reply_with_dna",
      "post_reply_to_google",
      "search_reviews_semantically",
    ],
    maxTokens: 1024,
    temperature: 0.7,
  },

  posts: {
    id: "posts",
    name: "Posts Creator Agent",
    description: "Creates and manages Google Business posts",
    tools: [
      "get_recent_posts",
      "generate_post_content",
      "create_post",
      "improve_post",
    ],
    maxTokens: 1024,
    temperature: 0.8,
  },

  insights: {
    id: "insights",
    name: "Analytics Advisor Agent",
    description: "Analyzes business performance and provides recommendations",
    tools: [
      "get_business_insights",
      "analyze_review_patterns",
      "get_performance_trends",
    ],
    maxTokens: 1024,
    temperature: 0.6,
  },

  profile: {
    id: "profile",
    name: "Profile Optimizer Agent",
    description: "Manages and optimizes business profile information",
    tools: [
      "get_profile_info",
      "update_profile",
      "suggest_improvements",
    ],
    maxTokens: 1024,
    temperature: 0.5,
  },

  "knowledge-base": {
    id: "knowledge-base",
    name: "Knowledge Base Agent",
    description: "Manages FAQ and business knowledge",
    tools: [
      "search_knowledge_base",
      "add_kb_entry",
      "update_kb_entry",
    ],
    maxTokens: 1024,
    temperature: 0.5,
  },
};

// =============================================================================
// TAB TO AGENT MAPPING
// =============================================================================

export const TAB_AGENT_MAP: Record<TabContext, AgentType> = {
  "overview": "overview",
  "reviews": "reviews",
  "posts": "posts",
  "insights": "insights",
  "profile": "profile",
  "media": "profile",
  "knowledge-base": "knowledge-base",
  "brand-dna": "profile",
};

// =============================================================================
// AGENT LOOP (Based on Manus pattern)
// =============================================================================

/**
 * Agent execution loop - one tool per iteration
 *
 * Pattern from Manus:
 * 1. Analyze event/request
 * 2. Select appropriate tool
 * 3. Execute tool
 * 4. Wait for result
 * 5. Iterate until complete
 * 6. Deliver result
 */
export function createAgentLoop(_config: AgentConfig) {
  return {
    maxIterations: 5,

    async execute(_userMessage: string, _context: Record<string, unknown>) {
      const state: AgentLoopState = {
        iteration: 0,
        maxIterations: 5,
        lastToolUsed: null,
        status: "analyzing",
      };

      // This is a conceptual structure - actual implementation would use AI SDK
      while (state.iteration < state.maxIterations && state.status !== "complete") {
        state.iteration++;

        // 1. Analyze
        state.status = "analyzing";
        // AI determines which tool to use based on context

        // 2. Execute single tool
        state.status = "executing";
        // Execute the selected tool

        // 3. Wait for result
        state.status = "waiting";
        // Process tool result

        // 4. Check if complete
        // If task is done, set status to complete
      }

      return state;
    },
  };
}

// =============================================================================
// AGENT ROUTER
// =============================================================================

/**
 * Routes requests to the appropriate specialized agent
 */
export function routeToAgent(tabContext: TabContext): AgentConfig {
  const agentType = TAB_AGENT_MAP[tabContext];
  return AGENT_CONFIGS[agentType];
}

/**
 * Determines if a request should be delegated to another agent
 */
export function shouldDelegate(
  currentAgent: AgentType,
  userIntent: string
): { delegate: boolean; targetAgent?: AgentType; reason?: string } {
  const delegationRules: Record<AgentType, Array<{ pattern: RegExp; target: AgentType }>> = {
    overview: [
      { pattern: /reply|respond|رد/i, target: "reviews" },
      { pattern: /post|publish|نشر/i, target: "posts" },
      { pattern: /faq|knowledge|معرفة/i, target: "knowledge-base" },
    ],
    reviews: [],
    posts: [],
    insights: [],
    profile: [],
    "knowledge-base": [],
  };

  const rules = delegationRules[currentAgent];
  for (const rule of rules) {
    if (rule.pattern.test(userIntent)) {
      return {
        delegate: true,
        targetAgent: rule.target,
        reason: `This task is better handled by the ${rule.target} specialist`,
      };
    }
  }

  return { delegate: false };
}
