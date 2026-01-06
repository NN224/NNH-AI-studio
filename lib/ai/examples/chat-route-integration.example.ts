/* eslint-disable no-console */
/**
 * NNH AI Studio - Chat Route Integration Example
 *
 * THIS IS AN EXAMPLE/TEMPLATE FILE - Not meant for direct import.
 * Copy the patterns to your actual implementation.
 *
 * This file shows how to integrate the Semantic Router into your chat route.
 *
 * ============================================================================
 * BEFORE (Current Implementation)
 * ============================================================================
 *
 * ```typescript
 * // app/api/chat/route.ts - Current flow
 *
 * export async function POST(req: Request) {
 *   // ... auth, rate limit ...
 *
 *   // Build ONE big system prompt with ALL context
 *   let systemPrompt = buildSystemPrompt({
 *     mode: "owner-assistant",
 *     locationContext,
 *     includeToolsGuide: true,  // All 13 tools
 *   });
 *
 *   // Add tab context as text (not routing)
 *   if (activeTab && TAB_CONTEXT_PROMPTS[activeTab]) {
 *     systemPrompt += TAB_CONTEXT_PROMPTS[activeTab];
 *   }
 *
 *   // Send to LLM with ALL tools
 *   const result = streamText({
 *     model: provider.model,
 *     system: systemPrompt,  // ~2,600 tokens
 *     messages,
 *     tools: agentTools,     // All 13 tools
 *   });
 * }
 * ```
 *
 * ============================================================================
 * AFTER (With Semantic Router)
 * ============================================================================
 */

/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { streamText, type LanguageModel } from "ai";
import type { ModelMessage } from "@ai-sdk/provider-utils";

// Import the semantic router
import {
  smartRoute,
  initializeIntentEmbeddings,
  type AgentType,
  type RouteResult,
} from "../semantic-router";

// Import agent configurations (from your examples)
import { AGENT_CONFIGS } from "./agent-architecture";
import { TOOLS_BY_AGENT } from "./tools-registry";
import { AGENT_PROMPTS, buildAgentPrompt } from "./prompt-templates";

// =============================================================================
// AGENT LOADER
// =============================================================================

interface AgentConfig {
  systemPrompt: string;
  tools: any; // Tools type varies by implementation
  maxTokens: number;
}

/**
 * Load the appropriate agent configuration based on route result
 */
function loadAgent(
  agentType: AgentType,
  context?: {
    locationId?: string;
    locationName?: string;
    businessType?: string;
  }
): AgentConfig {
  // Get prompt template for this agent
  const promptTemplate = AGENT_PROMPTS[agentType];

  // Build system prompt with context
  const systemPrompt = buildAgentPrompt(promptTemplate, {
    locationName: context?.locationName,
    businessType: context?.businessType,
  });

  // Get tools for this agent
  const tools = TOOLS_BY_AGENT[agentType];

  // Get token limit from config
  const config = AGENT_CONFIGS[agentType];

  return {
    systemPrompt,
    tools: tools as Record<string, unknown>,
    maxTokens: config?.maxTokens || 1024,
  };
}

// =============================================================================
// INTEGRATION EXAMPLE
// =============================================================================

/**
 * Example of how to modify your POST handler to use semantic routing.
 *
 * Key changes:
 * 1. Initialize embeddings on first request
 * 2. Route message BEFORE calling LLM
 * 3. Load agent-specific prompt and tools
 * 4. Use focused agent instead of "one size fits all"
 */
async function examplePostHandler(
  message: string,
  activeTab?: string,
  locationContext?: {
    id: string;
    name: string;
    category?: string;
  }
) {
  // =========================================
  // STEP 1: Initialize router (once)
  // =========================================
  // This caches intent embeddings - call once at startup or first request
  await initializeIntentEmbeddings();

  // =========================================
  // STEP 2: Route the message
  // =========================================
  const route = await smartRoute(message, activeTab, {
    preferCurrentTab: true,  // Give weight to current tab
    minConfidence: 0.65,     // Fallback to overview if unsure
  });

  console.log(`[Chat] Routed to ${route.agent} (${(route.confidence * 100).toFixed(1)}%)`);
  console.log(`[Chat] Reasoning: ${route.reasoning}`);

  // =========================================
  // STEP 3: Load specialized agent
  // =========================================
  const agent = loadAgent(route.agent, {
    locationId: locationContext?.id,
    locationName: locationContext?.name,
    businessType: locationContext?.category,
  });

  // =========================================
  // STEP 4: Call LLM with focused context
  // =========================================
  // Now we use:
  // - Agent-specific system prompt (~800 tokens vs ~2,600)
  // - Agent-specific tools (3-5 vs 13)

  // Example response structure (not actual implementation)
  return {
    route,
    agent: route.agent,
    systemPromptTokens: "~800",  // vs ~2,600 before
    toolCount: Object.keys(agent.tools).length,  // 3-5 vs 13
  };
}

// =============================================================================
// FULL INTEGRATION CODE (Copy to your route.ts)
// =============================================================================

/**
 * Drop-in replacement for generateResponseWithFallback
 *
 * Replace your current generateResponseWithFallback with this version
 * that uses semantic routing.
 */
export async function generateResponseWithRouting(
  providers: Array<{ name: string; model: LanguageModel; available: boolean }>,
  userMessage: string,
  messages: ModelMessage[],
  chatId: string,
  options: {
    locationContext?: {
      id: string;
      name: string;
      category?: string | null;
    };
    activeTab?: string;
  }
): Promise<{ response: Response; providerName: string; route: RouteResult } | null> {
  // Initialize router if needed
  await initializeIntentEmbeddings();

  // Route the message
  const route = await smartRoute(userMessage, options.activeTab, {
    preferCurrentTab: true,
    minConfidence: 0.65,
  });

  // Load agent
  const agent = loadAgent(route.agent, {
    locationId: options.locationContext?.id,
    locationName: options.locationContext?.name,
    businessType: options.locationContext?.category || undefined,
  });

  // Try each provider
  for (const provider of providers) {
    try {
      const result = streamText({
        model: provider.model,
        system: agent.systemPrompt,  // Agent-specific prompt
        messages,
        tools: agent.tools,          // Agent-specific tools (3-5)
        // Note: maxTokens goes in provider-specific options if needed
      });

      // Return streaming response
      const response = result.toUIMessageStreamResponse({
        headers: {
          "X-Chat-Id": chatId,
          "X-AI-Provider": provider.name,
          "X-Agent": route.agent,
          "X-Confidence": route.confidence.toString(),
        },
      });

      return { response, providerName: provider.name, route };

    } catch (error) {
      console.error(`[Chat] Provider ${provider.name} failed:`, error);
      continue;
    }
  }

  return null;
}

// =============================================================================
// MINIMAL INTEGRATION (Quick Start)
// =============================================================================

/**
 * Minimal changes to add to your existing route.ts:
 *
 * 1. Add import at top:
 *    ```typescript
 *    import { smartRoute, initializeIntentEmbeddings } from "@/lib/ai/semantic-router";
 *    ```
 *
 * 2. Add at start of POST handler (after auth):
 *    ```typescript
 *    await initializeIntentEmbeddings();
 *    ```
 *
 * 3. Before building system prompt:
 *    ```typescript
 *    const route = await smartRoute(firstMessageContent || "", activeTab);
 *    console.log(`[Route] ${route.agent} (${route.confidence})`);
 *    ```
 *
 * 4. Add route info to response headers:
 *    ```typescript
 *    headers: {
 *      "X-Chat-Id": chatId,
 *      "X-Agent": route.agent,
 *    }
 *    ```
 *
 * That's it! You can then gradually migrate to specialized agents.
 */

// =============================================================================
// TESTING
// =============================================================================

/**
 * Test the semantic router with sample messages
 */
export async function testRouter() {
  await initializeIntentEmbeddings();

  const testCases = [
    // Reviews
    { message: "show me negative reviews", expected: "reviews" },
    { message: "رد على الريفيو", expected: "reviews" },
    { message: "what are customers saying", expected: "reviews" },

    // Posts
    { message: "create a new post", expected: "posts" },
    { message: "اعملي بوست", expected: "posts" },

    // Insights
    { message: "how is my business doing", expected: "insights" },
    { message: "show analytics", expected: "insights" },

    // Profile
    { message: "update business hours", expected: "profile" },
    { message: "edit description", expected: "profile" },

    // Knowledge Base
    { message: "what's our refund policy", expected: "knowledge-base" },

    // Overview (greetings)
    { message: "hello", expected: "overview" },
    { message: "مرحبا", expected: "overview" },
    { message: "what's new", expected: "overview" },
  ];

  console.log("\n=== Semantic Router Tests ===\n");

  for (const testCase of testCases) {
    const result = await smartRoute(testCase.message);
    const passed = result.agent === testCase.expected;
    const icon = passed ? "✅" : "❌";

    console.log(`${icon} "${testCase.message}"`);
    console.log(`   Expected: ${testCase.expected}, Got: ${result.agent} (${(result.confidence * 100).toFixed(1)}%)`);
    console.log();
  }
}
