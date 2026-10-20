// lib/ai/tools/memory.ts
// Memory and preference tools

import { z } from "zod";
import { tool } from "ai";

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
      const key =
        input.preferenceKey === "custom" && (input.customKey ?? "") !== ""
          ? (input.customKey ?? "")
          : input.preferenceKey;

      return {
        success: true,
        message:
          "Preference preview ready. Approve to save it for future chats.",
        preview: {
          preferenceKey: key,
          preferenceValue: input.preferenceValue,
        },
        action: "execute_remember_preference",
        confirmationData: {
          locationId: input.locationId,
          preferenceKey: key,
          preferenceValue: input.preferenceValue,
        },
        requiresConfirmation: true,
      };
    },
  }),
};
