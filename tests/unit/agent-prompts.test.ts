import { describe, expect, it } from "@jest/globals";
import { agentTools } from "@/lib/ai/tools";
import { getToolsGuidePrompt } from "@/lib/ai/prompts/tools-guide";
import {
  getSpecialistPrompt,
  type SpecialistMode,
} from "@/lib/ai/prompts/specialists";

const specialistModes: SpecialistMode[] = [
  "reviews-specialist",
  "content-creator",
  "data-analyst",
  "general-manager",
  "profile-optimizer",
  "media-specialist",
  "insights-analyst",
  "settings-advisor",
];

function extractBacktickTokens(section: string): string[] {
  return [...section.matchAll(/`([a-z][a-z0-9_]+)`/g)].map((match) => match[1]);
}

function extractAvailableToolsSections(prompt: string): string[] {
  return [
    ...prompt.matchAll(
      /## Available Tools:\n([\s\S]*?)(?:\n## |\nRemember:|$)/g,
    ),
  ].map((match) => match[1]);
}

describe("agent prompts", () => {
  it("only references registered tools inside the tools guide", () => {
    const prompt = getToolsGuidePrompt();
    const referencedTools = extractBacktickTokens(prompt);

    for (const toolName of referencedTools) {
      expect(toolName in agentTools).toBe(true);
    }
  });

  it("only references registered tools inside specialist Available Tools sections", () => {
    for (const mode of specialistModes) {
      const prompt = getSpecialistPrompt(mode);
      const sections = extractAvailableToolsSections(prompt);

      for (const section of sections) {
        const referencedTools = extractBacktickTokens(section);
        for (const toolName of referencedTools) {
          expect(toolName in agentTools).toBe(true);
        }
      }
    }
  });
});
