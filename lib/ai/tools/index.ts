// lib/ai/tools/index.ts
// Combines all tool modules into a single agentTools export

import { reviewTools } from "./reviews";
import { profileTools } from "./profile";
import { analyticsTools } from "./analytics";
import { postTools } from "./posts";
import { memoryTools } from "./memory";
import { autonomousTools } from "./autonomous";
import { predictionTools } from "./predictions";
import { competitorTools } from "./competitors";
import { notificationTools } from "./notifications";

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

  // Post tools (2 tools)
  ...postTools,

  // Memory tools (3 tools)
  ...memoryTools,

  // Autonomous tools (6 tools)
  ...autonomousTools,

  // Prediction tools (3 tools)
  ...predictionTools,

  // Competitor tools (4 tools)
  ...competitorTools,

  // Notification tools (5 tools)
  ...notificationTools,
};

// Export tool names as a type
export type AgentToolName = keyof typeof agentTools;
