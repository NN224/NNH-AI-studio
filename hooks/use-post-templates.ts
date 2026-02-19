// hooks/use-post-templates.ts
"use client";

import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import type { PostTopicType, CTAType, AITone } from "@/lib/validations/post";
import {
  getTemplatesAction,
  createTemplateAction,
  deleteTemplateAction,
  incrementTemplateUsageAction,
} from "@/app/actions/post-templates";
import { logError } from "@/lib/logger";

export interface PostTemplate {
  id: string;
  name: string;
  description?: string;
  icon: string;
  topicType: PostTopicType;
  summary?: string;
  ctaType?: CTAType;
  ctaUrl?: string;
  eventTitle?: string;
  eventDuration?: number;
  offerCouponCode?: string;
  offerTerms?: string;
  offerRedeemUrl?: string;
  aiTone?: AITone;
  usageCount: number;
  lastUsedAt?: string;
  createdAt: string;
}

export interface CreateTemplateData {
  name: string;
  description?: string;
  icon?: string;
  topicType: PostTopicType;
  summary?: string;
  ctaType?: CTAType;
  ctaUrl?: string;
  eventTitle?: string;
  eventDuration?: number;
  offerCouponCode?: string;
  offerTerms?: string;
  offerRedeemUrl?: string;
  aiTone?: AITone;
}

interface UsePostTemplatesReturn {
  templates: PostTemplate[];
  isLoading: boolean;
  error: string | null;
  fetchTemplates: () => Promise<void>;
  createTemplate: (data: CreateTemplateData) => Promise<PostTemplate>;
  deleteTemplate: (id: string) => Promise<void>;
  incrementUsage: (id: string) => Promise<void>;
}

/**
 * Hook for managing post templates
 *
 * @param locationId - Optional location ID to filter templates
 *
 * @example
 * ```tsx
 * const { templates, createTemplate, isLoading } = usePostTemplates(locationId);
 *
 * // Load a template into form
 * const handleLoadTemplate = (template: PostTemplate) => {
 *   form.setValue("topicType", template.topicType);
 *   form.setValue("summary", template.summary || "");
 *   // ...etc
 * };
 * ```
 */
export function usePostTemplates(locationId?: string): UsePostTemplatesReturn {
  const [templates, setTemplates] = useState<PostTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTemplates = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await getTemplatesAction({ locationId });

      if (!result.success) {
        throw new Error(
          (result.error ?? "").trim() !== ""
            ? result.error
            : "Failed to fetch templates",
        );
      }

      // Map DB types to interface types (null -> undefined, Date -> string)
      const mappedTemplates = (result.data?.templates || []).map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description ?? undefined,
        icon: t.icon ?? "📝",
        topicType: t.topicType as PostTopicType,
        summary: t.summary ?? undefined,
        ctaType: t.ctaType as CTAType | undefined,
        ctaUrl: t.ctaUrl ?? undefined,
        eventTitle: t.eventTitle ?? undefined,
        eventDuration: t.eventDuration ?? undefined,
        offerCouponCode: t.offerCouponCode ?? undefined,
        offerTerms: t.offerTerms ?? undefined,
        offerRedeemUrl: t.offerRedeemUrl ?? undefined,
        aiTone: t.aiTone as AITone | undefined,
        usageCount: t.usageCount ?? 0,
        lastUsedAt: t.lastUsedAt?.toISOString(),
        createdAt: t.createdAt.toISOString(),
      }));
      setTemplates(mappedTemplates);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load templates";
      setError(message);
      logError("Error fetching templates:", err);
    } finally {
      setIsLoading(false);
    }
  }, [locationId]);

  const createTemplate = useCallback(
    async (data: CreateTemplateData): Promise<PostTemplate> => {
      const result = await createTemplateAction({
        ...data,
        locationId,
        icon: (data.icon ?? "").trim() !== "" ? data.icon! : "📝",
        ctaUrl: data.ctaUrl ?? "",
        offerRedeemUrl: data.offerRedeemUrl ?? "",
      });

      if (!result.success) {
        throw new Error(
          (result.error ?? "").trim() !== ""
            ? result.error
            : "Failed to create template",
        );
      }

      const t = result.data?.template;
      if (!t) {
        throw new Error("No template returned");
      }

      // Map DB types to interface types
      const mappedTemplate: PostTemplate = {
        id: t.id,
        name: t.name,
        description: t.description ?? undefined,
        icon: t.icon ?? "📝",
        topicType: t.topicType as PostTopicType,
        summary: t.summary ?? undefined,
        ctaType: t.ctaType as CTAType | undefined,
        ctaUrl: t.ctaUrl ?? undefined,
        eventTitle: t.eventTitle ?? undefined,
        eventDuration: t.eventDuration ?? undefined,
        offerCouponCode: t.offerCouponCode ?? undefined,
        offerTerms: t.offerTerms ?? undefined,
        offerRedeemUrl: t.offerRedeemUrl ?? undefined,
        aiTone: t.aiTone as AITone | undefined,
        usageCount: t.usageCount ?? 0,
        lastUsedAt: t.lastUsedAt?.toISOString(),
        createdAt: t.createdAt.toISOString(),
      };

      setTemplates((prev) => [mappedTemplate, ...prev]);
      toast.success("Template saved successfully");

      return mappedTemplate;
    },
    [locationId],
  );

  const deleteTemplate = useCallback(async (id: string) => {
    const result = await deleteTemplateAction({ id });

    if (!result.success) {
      throw new Error(
        (result.error ?? "").trim() !== ""
          ? result.error
          : "Failed to delete template",
      );
    }

    setTemplates((prev) => prev.filter((t) => t.id !== id));
    toast.success("Template deleted");
  }, []);

  const incrementUsage = useCallback(async (id: string) => {
    try {
      const result = await incrementTemplateUsageAction({ id });

      if (result.success) {
        setTemplates((prev) =>
          prev.map((t) =>
            t.id === id
              ? {
                  ...t,
                  usageCount: t.usageCount + 1,
                  lastUsedAt: new Date().toISOString(),
                }
              : t,
          ),
        );
      }
    } catch (err) {
      logError("Error incrementing usage:", err);
    }
  }, []);

  // Fetch templates on mount
  useEffect(() => {
    void fetchTemplates();
  }, [fetchTemplates]);

  return {
    templates,
    isLoading,
    error,
    fetchTemplates,
    createTemplate,
    deleteTemplate,
    incrementUsage,
  };
}

// Default templates that are always available
export const DEFAULT_TEMPLATES: PostTemplate[] = [
  {
    id: "default-weekly-special",
    name: "Weekly Special",
    description: "Announce your weekly deals",
    icon: "🎉",
    topicType: "OFFER",
    summary:
      "This week's special is here! Don't miss out on amazing deals available for a limited time only.",
    ctaType: "GET_OFFER",
    usageCount: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: "default-event-announcement",
    name: "Event Announcement",
    description: "Promote upcoming events",
    icon: "📅",
    topicType: "EVENT",
    summary:
      "Join us for an exciting event! Mark your calendars and be part of something special.",
    eventTitle: "Special Event",
    usageCount: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: "default-new-arrival",
    name: "New Arrival",
    description: "Showcase new products or services",
    icon: "✨",
    topicType: "STANDARD",
    summary:
      "Exciting news! We've just added something new that we can't wait to share with you.",
    ctaType: "LEARN_MORE",
    usageCount: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: "default-thank-you",
    name: "Thank You",
    description: "Show appreciation to customers",
    icon: "💝",
    topicType: "STANDARD",
    summary:
      "Thank you for your continued support! We truly appreciate each and every one of you.",
    usageCount: 0,
    createdAt: new Date().toISOString(),
  },
];
