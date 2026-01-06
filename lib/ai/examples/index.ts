/**
 * NNH AI Studio - Agent Architecture Examples
 *
 * This folder contains example implementations for the new
 * specialized agent architecture based on industry best practices.
 *
 * ============================================================================
 * ARCHITECTURE OVERVIEW
 * ============================================================================
 *
 * OLD APPROACH (Current):
 * ┌─────────────────────────────────────────────────────────────┐
 * │               Single Agent (All Tabs)                       │
 * │                   13 Tools                                  │
 * │               ~3,000 tokens prompt                          │
 * │                  Slow & Unfocused                           │
 * └─────────────────────────────────────────────────────────────┘
 *
 * NEW APPROACH (Recommended):
 * ┌─────────────────────────────────────────────────────────────┐
 * │                    Overview Agent                           │
 * │               5 Tools | ~800 tokens                         │
 * │            Orchestrates & Delegates                         │
 * └────────────────────────┬────────────────────────────────────┘
 *                          │
 *        ┌─────────────────┼─────────────────┐
 *        ▼                 ▼                 ▼
 * ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
 * │  Reviews    │   │   Posts     │   │  Insights   │
 * │  5 Tools    │   │   4 Tools   │   │   3 Tools   │
 * │  ~900 tok   │   │  ~700 tok   │   │  ~600 tok   │
 * └─────────────┘   └─────────────┘   └─────────────┘
 *
 * ============================================================================
 * FILES IN THIS FOLDER
 * ============================================================================
 *
 * 1. agent-architecture.ts
 *    - Agent types and configurations
 *    - Tab-to-agent mapping
 *    - Agent loop implementation (Manus pattern)
 *    - Delegation logic
 *
 * 2. tools-registry.ts
 *    - All tools organized by agent
 *    - Tool definitions with Zod schemas
 *    - Clear descriptions and parameters
 *
 * 3. prompt-templates.ts
 *    - Structured prompts (Replit pattern)
 *    - Identity, Capabilities, Rules, Protocol
 *    - Examples for each agent
 *
 * 4. overview-agent.example.ts
 *    - Complete Overview agent implementation
 *    - 5 specialized tools
 *    - System prompt in Arabic/English
 *    - Usage example
 *
 * 5. reviews-agent.example.ts
 *    - Complete Reviews agent implementation
 *    - DNA-aware reply generation
 *    - Semantic search
 *    - Approval handling
 *
 * 6. chat-route-integration.example.ts
 *    - How to integrate Semantic Router into chat route
 *    - Before/After code comparison
 *    - Testing utilities
 *
 * ============================================================================
 * SEMANTIC ROUTER (lib/ai/semantic-router.ts)
 * ============================================================================
 *
 * The Semantic Router provides fast intent-based routing using embeddings:
 *
 * ```
 * User Message
 *      │
 *      ▼
 * ┌─────────────────┐
 * │ Semantic Router │  ← No LLM call! (~50ms)
 * │   (Embeddings)  │
 * └────────┬────────┘
 *          │
 *    ┌─────┴─────┬─────────┬─────────┐
 *    ▼           ▼         ▼         ▼
 * Reviews    Posts    Insights   Overview
 * Agent      Agent     Agent      Agent
 * ```
 *
 * Features:
 * - Pre-computed intent embeddings (cached)
 * - Keyword-based fast path for obvious intents
 * - Tab context boost (prefer current tab)
 * - Confidence threshold with overview fallback
 * - Arabic + English intent examples
 *
 * Usage:
 * ```typescript
 * import { smartRoute, initializeIntentEmbeddings } from "@/lib/ai/semantic-router";
 *
 * // Initialize once at startup
 * await initializeIntentEmbeddings();
 *
 * // Route each message
 * const route = await smartRoute(userMessage, activeTab);
 * console.log(route.agent);      // "reviews"
 * console.log(route.confidence); // 0.87
 * ```
 *
 * ============================================================================
 * KEY PATTERNS USED
 * ============================================================================
 *
 * From Cursor:
 * - Tool definitions with clear descriptions
 * - Required vs optional parameters
 * - Explanation parameter for logging
 *
 * From Manus:
 * - Single tool per iteration
 * - Event → Select → Execute → Wait → Iterate
 * - Deliberate, sequential processing
 *
 * From v0 (Vercel):
 * - Specialized agents for complex tasks
 * - SearchRepo launches a sub-agent
 * - TodoManager for 3-7 tasks
 *
 * From Replit:
 * - Structured prompts:
 *   1. Identity
 *   2. Capabilities
 *   3. Rules
 *   4. Environment
 *   5. Protocol
 *
 * ============================================================================
 * MIGRATION PLAN
 * ============================================================================
 *
 * Phase 1: Refactor Tools (tools-registry.ts pattern) ✅ DONE
 * - Split current 13 tools into domain groups
 * - Add explanation parameter to all tools
 * - Create tool getters per agent type
 *
 * Phase 2: Create Agent Prompts (prompt-templates.ts pattern) ✅ DONE
 * - Write focused prompts for each agent
 * - Keep each under 1000 tokens
 * - Include examples in Arabic
 *
 * Phase 3: Implement Semantic Router ✅ DONE (lib/ai/semantic-router.ts)
 * - Fast intent detection using embeddings
 * - Route to specialized agent BEFORE LLM call
 * - Fallback to overview if confidence low
 *
 * Phase 4: Update Chat Route (see chat-route-integration.example.ts)
 * - Import and initialize semantic router
 * - Use agent-specific tools and prompts
 * - Add route info to response headers
 *
 * ============================================================================
 * TOKEN COMPARISON
 * ============================================================================
 *
 * Current (Single Agent):
 * - Core prompt: ~300 tokens
 * - Owner mode: ~600 tokens
 * - Tools guide: ~1,200 tokens
 * - Context: ~500 tokens
 * - TOTAL: ~2,600 tokens (every request)
 *
 * New (Per Agent):
 * - Overview: ~800 tokens
 * - Reviews: ~900 tokens
 * - Posts: ~700 tokens
 * - Insights: ~600 tokens
 * - SAVINGS: ~1,800 tokens per request!
 *
 * ============================================================================
 */

// Export all modules
export * from "./agent-architecture";
export * from "./tools-registry";
export * from "./prompt-templates";

// Re-export specific implementations
export {
  OVERVIEW_AGENT_CONFIG,
  buildOverviewSystemPrompt,
  overviewAgentTools,
} from "./overview-agent.example";

export {
  REVIEWS_AGENT_CONFIG,
  buildReviewsSystemPrompt,
  reviewsAgentTools,
  handleReviewApproval,
} from "./reviews-agent.example";
