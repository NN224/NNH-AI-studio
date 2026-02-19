// lib/ai/tools/memory.ts
// Memory and preference tools

import { z } from "zod";
import { tool } from "ai";
import {
  getAllMemories,
  getRelevantMemories,
  setPreference,
  getPreference,
} from "../memory";
import { logError } from "@/lib/logger";

export const memoryTools = {
  remember_preference: tool({
    description: `Store a user preference to remember for future interactions.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      preferenceKey: z.enum([
        "response_style",
        "preferred_language",
        "emoji_preference",
        "response_length",
        "signature_style",
        "custom",
      ]),
      preferenceValue: z.string(),
      customKey: z.string().optional(),
    }),
    execute: async (input) => {
      const { locationId, preferenceKey, preferenceValue, customKey } = input;
      try {
        const key =
          preferenceKey === "custom" && (customKey ?? "") !== ""
            ? (customKey ?? "")
            : preferenceKey;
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
        logError("[remember_preference] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  recall_context: tool({
    description: `Retrieve relevant memories and preferences for the current conversation.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      query: z.string().optional(),
      limit: z.number().min(1).max(20).default(10).optional(),
    }),
    execute: async (input) => {
      const { locationId, query, limit = 10 } = input;
      try {
        const memories =
          (query ?? "") !== ""
            ? await getRelevantMemories(locationId, query ?? "", { limit })
            : await getAllMemories(locationId);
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
        logError("[recall_context] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_preference: tool({
    description: `Get a specific preference value for a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      preferenceKey: z.string(),
    }),
    execute: async (input) => {
      const { locationId, preferenceKey } = input;
      try {
        const preference = await getPreference(locationId, preferenceKey);
        if (!preference)
          return {
            success: true,
            found: false,
            message: `No preference found for: ${preferenceKey}`,
          };
        return {
          success: true,
          found: true,
          key: preferenceKey,
          value: preference.value,
          sourceType: preference.sourceType,
        };
      } catch (error) {
        logError("[get_preference] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
