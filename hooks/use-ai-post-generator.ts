// hooks/use-ai-post-generator.ts
"use client";

import { useState, useCallback } from "react";
import type { AITone, PostTopicType } from "@/lib/validations/post";
import { generatePostContentAction } from "@/app/actions/posts";

interface GenerateOptions {
  locationId: string;
  topicType: PostTopicType;
  tone: AITone;
  locale?: "en" | "ar";
  businessName?: string;
  eventTitle?: string;
  offerDetails?: string;
}

interface ImproveOptions {
  locationId: string;
  content: string;
  tone: AITone;
  topicType: PostTopicType;
  locale?: "en" | "ar";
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
        const result = await generatePostContentAction({
          locationId: options.locationId,
          mode: "generate",
          topicType: options.topicType,
          tone: options.tone,
          locale: options.locale,
          eventTitle: options.eventTitle,
          offerDetails: options.offerDetails,
        });

        if (!result.success || !result.data) {
          throw new Error(
            (result.error ?? "").trim() !== ""
              ? result.error
              : "Failed to generate content",
          );
        }

        return result.data.content;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to generate content";
        setError(message);
        throw new Error(message, { cause: err });
      } finally {
        setIsGenerating(false);
      }
    },
    [],
  );

  const improve = useCallback(
    async (options: ImproveOptions): Promise<string> => {
      setIsGenerating(true);
      setError(null);

      try {
        const result = await generatePostContentAction({
          locationId: options.locationId,
          mode: "improve",
          topicType: options.topicType,
          tone: options.tone,
          locale: options.locale,
          existingContent: options.content,
        });

        if (!result.success || !result.data) {
          throw new Error(
            (result.error ?? "").trim() !== ""
              ? result.error
              : "Failed to improve content",
          );
        }

        return result.data.content;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to improve content";
        setError(message);
        throw new Error(message, { cause: err });
      } finally {
        setIsGenerating(false);
      }
    },
    [],
  );

  return {
    generate,
    improve,
    isGenerating,
    error,
  };
}
