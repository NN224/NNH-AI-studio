// lib/ai/prompts/index.ts

/**
 * Modular Prompt Builder
 *
 * This is the main entry point for building system prompts.
 * It combines different prompt layers based on the agent mode.
 *
 * Benefits:
 * - Smaller prompts = lower cost & faster responses
 * - Easy to maintain and update individual sections
 * - Different modes load only what they need
 */

import { getCorePrompt } from "./core";
import { getOwnerModePrompt } from "./owner-mode";
import { getToolsGuidePrompt } from "./tools-guide";
import {
  buildLocationContext,
  buildMinimalLocationContext,
  type LocationContext,
  type EnhancedBusinessDNA,
  type ProfileScoreContext,
} from "./context-builder";
import {
  getSpecialistPrompt,
  getSpecialistModeFromTab,
  type SpecialistMode,
} from "./specialists";
import {
  getVisitorModePrompt,
  getUserModePrompt,
  getWelcomeMessage,
  getQuickActions,
  shouldOfferHandoff,
  getHandoffMessage,
} from "./widget-mode";

// Re-export types for external use
export type {
  LocationContext,
  EnhancedBusinessDNA,
  ProfileScoreContext,
  SpecialistMode,
};
export { getSpecialistModeFromTab };

// Re-export widget-mode functions
export {
  getVisitorModePrompt,
  getUserModePrompt,
  getWelcomeMessage,
  getQuickActions,
  shouldOfferHandoff,
  getHandoffMessage,
};

/**
 * Agent modes determine which prompt layers to load
 */
export type AgentMode =
  | "owner-assistant" // Business owner in dashboard (general)
  | "auto-responder" // Background job for auto-replies
  | "customer-agent" // Customer-facing chat widget
  | "specialist"; // Context-aware specialist (reviews, posts, etc.)

/**
 * Options for building prompts
 */
export interface BuildPromptOptions {
  mode: AgentMode;
  locationContext?: LocationContext;
  includeToolsGuide?: boolean;
  learnedPatternsContext?: string;
  /** Memory context string (preferences, patterns, insights) */
  memoryContext?: string;
  /** Specialist mode (required when mode is "specialist") */
  specialistMode?: SpecialistMode;
}

/**
 * Build a complete system prompt based on mode and context
 *
 * Token estimates:
 * - Core: ~300 tokens
 * - Owner Mode: ~600 tokens
 * - Tools Guide: ~1,200 tokens
 * - Location Context: ~200-800 tokens (depends on DNA)
 * - Learned Patterns: ~200-400 tokens (if any)
 *
 * Total for Owner Mode: ~2,500-3,300 tokens (vs ~8,000 before!)
 */
export function buildSystemPrompt(options: BuildPromptOptions): string {
  const {
    mode,
    locationContext,
    includeToolsGuide = true,
    learnedPatternsContext,
    memoryContext,
  } = options;

  const sections: string[] = [];

  // 1. Core Identity (always included)
  sections.push(getCorePrompt());

  // 2. Mode-specific prompt
  switch (mode) {
    case "owner-assistant":
      sections.push(getOwnerModePrompt());
      break;

    case "specialist":
      // Context-aware specialist mode (reviews, posts, insights, etc.)
      if (options.specialistMode) {
        sections.push(getSpecialistPrompt(options.specialistMode));
      } else {
        // Fallback to general manager if no specialist mode specified
        sections.push(getSpecialistPrompt("general-manager"));
      }
      break;

    case "auto-responder":
      // TODO: Add auto-responder mode in Phase 2
      sections.push(getAutoResponderPrompt());
      break;

    case "customer-agent":
      // TODO: Add customer agent mode in Phase 3
      sections.push(getCustomerAgentPrompt());
      break;
  }

  // 3. Tools Guide (if enabled and mode uses tools)
  if (includeToolsGuide && mode !== "customer-agent") {
    sections.push(getToolsGuidePrompt());
  }

  // 4. Location Context (if provided)
  if (locationContext) {
    if (mode === "customer-agent") {
      // Customers get minimal context
      sections.push(buildMinimalLocationContext(locationContext));
    } else {
      // Owners get full context
      sections.push(buildLocationContext(locationContext));
    }
  }

  // 5. Memory Context (AI memory about this business)
  if (memoryContext !== undefined && memoryContext !== "") {
    sections.push(memoryContext);
  }

  // 6. Learned Patterns (self-learning injection - legacy, being replaced by memory)
  if (learnedPatternsContext !== undefined && learnedPatternsContext !== "") {
    sections.push(learnedPatternsContext);
  }

  return sections.join("\n\n");
}

/**
 * Placeholder for Auto-Responder mode (Phase 2)
 */
function getAutoResponderPrompt(): string {
  return `<mode>
AUTO-RESPONDER MODE - Background job processing
Generate replies for reviews automatically.
</mode>

<auto_reply_rules>
- For 4-5 star reviews: Generate warm, thankful reply
- For 3 star reviews: Generate balanced reply, acknowledge feedback
- For 1-2 star reviews: Generate empathetic reply, offer resolution
- Always match Business DNA voice and rules
- Keep replies under 150 words
</auto_reply_rules>`;
}

/**
 * Customer Agent mode (Widget chatbot)
 * Uses visitor mode prompt by default, can be enhanced with user context
 */
function getCustomerAgentPrompt(): string {
  // Default to visitor mode with English locale
  // The actual locale will be passed when building the prompt dynamically
  return getVisitorModePrompt("en");
}

// ============================================================
// BACKWARDS COMPATIBILITY
// ============================================================

/**
 * Legacy function for backwards compatibility
 * Maps to the new modular system
 *
 * @deprecated Use buildSystemPrompt({ mode: "owner-assistant", ... }) instead
 */
export function buildSystemPromptLegacy(
  locationContext?: LocationContext,
): string {
  return buildSystemPrompt({
    mode: "owner-assistant",
    locationContext,
    includeToolsGuide: true,
  });
}

// Note: Use named export - buildSystemPrompt
