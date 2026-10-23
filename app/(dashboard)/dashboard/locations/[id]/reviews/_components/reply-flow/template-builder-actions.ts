"use client";

import { toast } from "sonner";
import { useTranslations } from "next-intl";
import type { UseFormSetValue } from "react-hook-form";
import { useServerAction } from "@/hooks/use-server-action";
import { optimizeTemplateAction } from "@/app/actions/optimize-template";
import {
  createReviewTemplateAction,
  updateReviewTemplateAction,
} from "@/app/actions/review-templates";
import type {
  ContentFieldKey,
  TemplateBuilderFormData,
} from "./template-builder-schema";
import type { ReviewTemplate } from "@/lib/db/schema";

interface UseTemplateBuilderActionsArgs {
  onSave: (template: ReviewTemplate) => void;
  // Read at completion time: the optimized content lands in the tab that is
  // active when the response arrives, not the one active at call time.
  getContentKey: () => ContentFieldKey;
  setValue: UseFormSetValue<TemplateBuilderFormData>;
}

export function useTemplateBuilderActions({
  onSave,
  getContentKey,
  setValue,
}: UseTemplateBuilderActionsArgs) {
  const t = useTranslations("review_templates");

  const { execute: executeCreate, isPending: isCreating } = useServerAction(
    createReviewTemplateAction,
    {
      showSuccessToast: false,
      showErrorToast: false,
      onSuccess: (data) => {
        if (data.template !== undefined) {
          toast.success(t("template_created"));
          onSave(data.template);
        }
      },
      onError: () => {
        toast.error(t("save_failed"));
      },
    },
  );

  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateReviewTemplateAction,
    {
      showSuccessToast: false,
      showErrorToast: false,
      onSuccess: (data) => {
        if (data.template !== undefined) {
          toast.success(t("template_updated"));
          onSave(data.template);
        }
      },
      onError: () => {
        toast.error(t("save_failed"));
      },
    },
  );

  const { execute: executeOptimize, isPending: isOptimizing } = useServerAction(
    optimizeTemplateAction,
    {
      showSuccessToast: false,
      showErrorToast: false,
      onSuccess: (data) => {
        if (data.optimizedContent !== undefined) {
          setValue(getContentKey(), data.optimizedContent, {
            shouldDirty: true,
            shouldValidate: true,
          });
          toast.success(t("ai_optimized"));
        }
      },
      onError: () => {
        toast.error(t("optimize_failed"));
      },
    },
  );

  return {
    executeCreate,
    executeUpdate,
    executeOptimize,
    isCreating,
    isUpdating,
    isOptimizing,
  };
}
