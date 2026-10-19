// lib/ai/tools/index.ts
// Combines all tool modules into a single agentTools export

import { reviewTools } from "./reviews";
import { profileTools } from "./profile";
import { analyticsTools } from "./analytics";
import { memoryTools } from "./memory";
import { notificationTools } from "./notifications";
import { operationsTools } from "./operations";
import { postTools } from "./posts";

// Re-export types
export * from "./types";
export * from "./posts";

// Combine all tools into a single object
export const agentTools = {
  // Review tools (16 tools)
  ...reviewTools,

  // Profile tools (7 tools)
  ...profileTools,

  // Analytics tools (4 tools)
  ...analyticsTools,

  // Post tools (1 tool)
  ...postTools,

  // Memory tools (3 tools)
  ...memoryTools,

  // Notification tools (5 tools)
  ...notificationTools,

  // Operations tools (22 tools)
  ...operationsTools,
};

// Export tool names as a type
export type AgentToolName = keyof typeof agentTools;
