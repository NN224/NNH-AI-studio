// lib/ai/tools/memory.ts
// Memory and preference tools

import { z } from "zod";
import { tool } from "ai";
import {
  setPreference,
  getPreference,
  getAllMemories,
  getRelevantMemories,
} from "../memory";

export const memoryTools = {
  /**
   * Tool 14: Remember Preference
   * Store user preferences for future interactions
   */
  remember_preference: tool({
    description: `Store a user preference to remember for future interactions.
Use this when the user explicitly tells you their preference (e.g., "always use formal tone", "don't include emojis").`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location this preference applies to"),
      preferenceKey: z
        .enum([
          "response_style",
          "preferred_language",
          "emoji_preference",
          "response_length",
          "signature_style",
          "custom",
        ])
        .describe("Type of preference"),
      preferenceValue: z.string().describe("The preference value"),
      customKey: z
        .string()
        .optional()
        .describe("Custom key name if preferenceKey is 'custom'"),
    }),
    execute: async (input) => {
      const { locationId, preferenceKey, preferenceValue, customKey } = input;

      try {
        const key =
          preferenceKey === "custom" && customKey ? customKey : preferenceKey;
        const memory = await setPreference(
          locationId,
          key,
          { value: preferenceValue },
          "explicit",
        );

        return {
          success: true,
          message: `Preference saved: ${key} = ${preferenceValue}`,
          memoryId: memory.id,
          locationId,
        };
      } catch (error) {
        console.error("[remember_preference] Error:", error);
        return {
          success: false,
          message: `Failed to save preference: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 15: Recall Context
   * Retrieve relevant memories and preferences for the current conversation
   */
  recall_context: tool({
    description: `Retrieve relevant memories and preferences for the current conversation.
Use this to personalize responses based on past interactions.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to recall context for"),
      query: z
        .string()
        .optional()
        .describe("Optional query to find relevant memories"),
      limit: z
        .number()
        .min(1)
        .max(20)
        .default(10)
        .optional()
        .describe("Max memories to return"),
    }),
    execute: async (input) => {
      const { locationId, query, limit = 10 } = input;

      try {
        let memories;
        if (query) {
          memories = await getRelevantMemories(locationId, query, { limit });
        } else {
          memories = await getAllMemories(locationId);
        }

        return {
          success: true,
          locationId,
          memories: memories.map((m) => ({
            id: m.id,
            type: m.memoryType,
            key: m.key,
            value: m.value,
            sourceType: m.sourceType,
            createdAt: m.createdAt,
          })),
          count: memories.length,
        };
      } catch (error) {
        console.error("[recall_context] Error:", error);
        return {
          success: false,
          message: `Failed to recall context: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 16: Get Preference
   * Get a specific preference value for a location
   */
  get_preference: tool({
    description: `Get a specific preference value for a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      preferenceKey: z.string().describe("The preference key to look up"),
    }),
    execute: async (input) => {
      const { locationId, preferenceKey } = input;

      try {
        const preference = await getPreference(locationId, preferenceKey);

        if (!preference) {
          return {
            success: true,
            found: false,
            message: `No preference found for key: ${preferenceKey}`,
          };
        }

        return {
          success: true,
          found: true,
          key: preferenceKey,
          value: preference.value,
          sourceType: preference.sourceType,
        };
      } catch (error) {
        console.error("[get_preference] Error:", error);
        return {
          success: false,
          message: `Failed to get preference: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
