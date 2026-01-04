// hooks/use-ai-post-generator.ts
"use client";

import { useState, useCallback } from "react";
import type { AITone, PostTopicType } from "@/lib/validations/post";

interface GenerateOptions {
  locationId: string;
  topicType: PostTopicType;
  tone: AITone;
  businessName?: string;
  eventTitle?: string;
  offerDetails?: string;
}

interface ImproveOptions {
  locationId: string;
  content: string;
  tone: AITone;
}

interface GenerateResponse {
  content: string;
  metadata: {
    mode: string;
    topicType: string;
    tone: string;
    hasDna: boolean;
    model: string;
  };
}

interface UseAIPostGeneratorReturn {
  generate: (options: GenerateOptions) => Promise<string>;
  improve: (options: ImproveOptions) => Promise<string>;
  isGenerating: boolean;
  error: string | null;
}

/**
 * AI Post Generator Hook
 *
 * Uses real AI (Gemini 2.0 Flash) to generate Google Business Profile posts
 * based on Business DNA and Knowledge Base.
 *
 * @example
 * ```tsx
 * const { generate, improve, isGenerating, error } = useAIPostGenerator();
 *
 * const handleGenerate = async () => {
 *   const content = await generate({
 *     locationId: "uuid-here",
 *     topicType: "STANDARD",
 *     tone: "friendly",
 *   });
 *   form.setValue("summary", content);
 * };
 * ```
 */
export function useAIPostGenerator(): UseAIPostGeneratorReturn {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(
    async (options: GenerateOptions): Promise<string> => {
      setIsGenerating(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/locations/${options.locationId}/posts/generate`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              mode: "generate",
              topicType: options.topicType,
              tone: options.tone,
              eventTitle: options.eventTitle,
              offerDetails: options.offerDetails,
            }),
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to generate content");
        }

        const data: GenerateResponse = await response.json();
        return data.content;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to generate content";
        setError(message);
        throw new Error(message);
      } finally {
        setIsGenerating(false);
      }
    },
    []
  );

  const improve = useCallback(
    async (options: ImproveOptions): Promise<string> => {
      setIsGenerating(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/locations/${options.locationId}/posts/generate`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              mode: "improve",
              topicType: "STANDARD", // Not used for improve but required by schema
              tone: options.tone,
              existingContent: options.content,
            }),
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to improve content");
        }

        const data: GenerateResponse = await response.json();
        return data.content;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to improve content";
        setError(message);
        throw new Error(message);
      } finally {
        setIsGenerating(false);
      }
    },
    []
  );

  return {
    generate,
    improve,
    isGenerating,
    error,
  };
}
