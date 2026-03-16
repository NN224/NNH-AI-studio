// lib/ai/tools/index.ts
// Combines all tool modules into a single agentTools export

import { reviewTools } from "./reviews";
import { profileTools } from "./profile";
import { analyticsTools } from "./analytics";
import { postTools } from "./posts";
import { memoryTools } from "./memory";
import { notificationTools } from "./notifications";
import { operationsTools } from "./operations";

// Re-export types
export * from "./types";

// Combine all tools into a single object
export const agentTools = {
  // Review tools (16 tools)
  ...reviewTools,

  // Profile tools (7 tools)
  ...profileTools,

  // Analytics tools (4 tools)
  ...analyticsTools,

  // Post tools (3 tools)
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
