// lib/ai/tools/index.ts
// Combines all tool modules into a single agentTools export

// Import all tool modules
import { reviewTools } from "./reviews";
import { profileTools } from "./profile";
import { postTools } from "./posts";
import { memoryTools } from "./memory";
import { analyticsTools } from "./analytics";
import { autonomousTools } from "./autonomous";
import { competitorTools } from "./competitors";
import { notificationTools } from "./notifications";

// Re-export types
export * from "./types";

// Combine all tools into a single object
export const agentTools = {
  // Review tools (get, filter, reply, sync)
  ...reviewTools,

  // Profile tools (stats, health, update location)
  ...profileTools,

  // Post tools (create, execute)
  ...postTools,

  // Memory tools (preferences, context)
  ...memoryTools,

  // Analytics tools (activity, alerts, pending actions, knowledge base)
  ...analyticsTools,

  // Autonomous agent tools (actions, anomalies)
  ...autonomousTools,

  // Competitor tools (search, add, analyze)
  ...competitorTools,

  // Notification tools (get, mark read)
  ...notificationTools,
};

// Export tool names as a type for use in frontend type guards
export type AgentToolName = keyof typeof agentTools;

// Re-export RegularHours type
export type { RegularHours } from "./types";
