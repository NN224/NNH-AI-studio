// lib/ai/tools/autonomous.ts
// Autonomous agent action tools

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { agentActions, anomalyDetections, locations } from "@/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";

export const autonomousTools = {
  /**
   * Tool 22: Get Pending Agent Actions
   * Retrieve actions suggested by the autonomous agent that need approval
   */
  get_pending_agent_actions: tool({
    description: `Retrieve actions suggested by the autonomous agent that need approval.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      limit: z.number().min(1).max(20).default(10).optional(),
    }),
    execute: async (input) => {
      const { locationId, limit = 10 } = input;

      try {
        const actions = await db
          .select()
          .from(agentActions)
          .where(
            and(
              eq(agentActions.locationId, locationId),
              eq(agentActions.status, "pending_approval"),
            ),
          )
          .orderBy(desc(agentActions.createdAt))
          .limit(limit);

        return {
          success: true,
          actions,
          count: actions.length,
          message:
            actions.length > 0
              ? `${actions.length} pending actions`
              : "No pending actions",
        };
      } catch (error) {
        console.error("[get_pending_agent_actions] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 23: Approve Agent Action
   * Approve a suggested action from the autonomous agent
   */
  approve_agent_action: tool({
    description: `Approve a suggested action from the autonomous agent.`,
    inputSchema: z.object({
      actionId: z.string().uuid().describe("The action ID to approve"),
    }),
    execute: async (input) => {
      const { actionId } = input;

      try {
        await db
          .update(agentActions)
          .set({ status: "approved" })
          .where(eq(agentActions.id, actionId));
        return { success: true, message: "Action approved" };
      } catch (error) {
        console.error("[approve_agent_action] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 24: Reject Agent Action
   * Reject a suggested action from the autonomous agent
   */
  reject_agent_action: tool({
    description: `Reject a suggested action from the autonomous agent.`,
    inputSchema: z.object({
      actionId: z.string().uuid().describe("The action ID to reject"),
      reason: z.string().optional().describe("Reason for rejection"),
    }),
    execute: async (input) => {
      const { actionId, reason } = input;

      try {
        await db
          .update(agentActions)
          .set({
            status: "rejected",
          })
          .where(eq(agentActions.id, actionId));
        return { success: true, message: "Action rejected" };
      } catch (error) {
        console.error("[reject_agent_action] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 26: Get Detected Anomalies
   * Retrieve anomalies detected by the autonomous agent
   */
  get_detected_anomalies: tool({
    description: `Retrieve anomalies detected by the autonomous agent.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      limit: z.number().min(1).max(20).default(10).optional(),
    }),
    execute: async (input) => {
      const { locationId, limit = 10 } = input;

      try {
        const anomalies = await db
          .select()
          .from(anomalyDetections)
          .where(eq(anomalyDetections.locationId, locationId))
          .orderBy(desc(anomalyDetections.detectedAt))
          .limit(limit);

        return {
          success: true,
          anomalies,
          count: anomalies.length,
        };
      } catch (error) {
        console.error("[get_detected_anomalies] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 27: Toggle Autonomous Mode
   * Enable or disable the autonomous AI agent for a location
   */
  toggle_autonomous_mode: tool({
    description: `Enable or disable the autonomous AI agent for a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      enabled: z.boolean().describe("true to enable, false to disable"),
    }),
    execute: async (input) => {
      const { locationId, enabled } = input;

      try {
        await db
          .update(locations)
          .set({ autonomousEnabled: enabled })
          .where(eq(locations.id, locationId));
        return {
          success: true,
          enabled,
          message: enabled
            ? "Autonomous mode enabled"
            : "Autonomous mode disabled",
        };
      } catch (error) {
        console.error("[toggle_autonomous_mode] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
