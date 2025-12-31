// lib/ai/prompts.ts
// ⚠️ DEPRECATED: This file is kept for backwards compatibility only.
// Use the new modular system in lib/ai/prompts/index.ts instead.
//
// Migration guide:
// OLD: import { buildSystemPrompt } from "@/lib/ai/prompts";
// NEW: import { buildSystemPrompt } from "@/lib/ai/prompts/index";
//
// OLD: buildSystemPrompt(locationContext)
// NEW: buildSystemPrompt({ mode: "owner-assistant", locationContext })

// Re-export everything from the new modular system
export {
  buildSystemPrompt,
  type LocationContext,
  type EnhancedBusinessDNA,
  type AgentMode,
  type BuildPromptOptions,
} from "./prompts/index";

// For backwards compatibility, also export the legacy function
export { buildSystemPromptLegacy } from "./prompts/index";

/**
 * @deprecated Use buildSystemPrompt from lib/ai/prompts/index.ts instead
 * 
 * This function is kept for backwards compatibility.
 * It wraps the new modular system with the old interface.
 */
// Note: The actual buildSystemPrompt is now re-exported from the new module
// If any code still uses the old signature, it will need to be updated
