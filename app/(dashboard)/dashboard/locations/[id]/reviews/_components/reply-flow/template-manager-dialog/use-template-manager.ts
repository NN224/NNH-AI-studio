"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  getReviewTemplatesAction,
  deleteReviewTemplateAction,
} from "@/app/actions/review-templates";
import { useServerAction } from "@/hooks/use-server-action";
import type { ReviewTemplate } from "@/lib/db/schema";

interface UseTemplateManagerArgs {
  open: boolean;
  locationId?: string;
}

export function useTemplateManager({ open, locationId }: UseTemplateManagerArgs) {
  const t = useTranslations("review_templates");

  // State
  const [templates, setTemplates] = useState<ReviewTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingTemplate, setEditingTemplate] = useState<
    ReviewTemplate | undefined
  >();
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  // Server Actions
  const { execute: executeDelete, isPending: isDeleting } = useServerAction(
    deleteReviewTemplateAction,
    {
      showSuccessToast: false,
      showErrorToast: true,
      onSuccess: () => {
        if (deleteConfirmId !== null) {
          setTemplates((prev) =>
            prev.filter((tmpl) => tmpl.id !== deleteConfirmId),
          );
          toast.success(t("template_deleted"));
          setDeleteConfirmId(null);
        }
      },
    },
  );

  // Load templates
  const loadTemplates = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const result = await getReviewTemplatesAction({
        locationId,
        activeOnly: false,
      });

      if (result.success === true && result.data !== undefined) {
        setTemplates(result.data.templates);
        setLoadError(false);
      } else {
        setTemplates([]);
        setLoadError(true);
      }
    } catch {
      setTemplates([]);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [locationId]);

  useEffect(() => {
    if (open) {
      void loadTemplates();
    }
  }, [open, loadTemplates]);

  // Handlers
  const handleCreate = (): void => {
    setEditingTemplate(undefined);
    setIsBuilderOpen(true);
  };

  const handleEdit = (template: ReviewTemplate): void => {
    setEditingTemplate(template);
    setIsBuilderOpen(true);
  };

  const handleBuilderSave = (template: ReviewTemplate): void => {
    if (editingTemplate) {
      // Update existing
      setTemplates((prev) =>
        prev.map((tmpl) => (tmpl.id === template.id ? template : tmpl)),
      );
    } else {
      // Add new
      setTemplates((prev) => [template, ...prev]);
    }
    setIsBuilderOpen(false);
    setEditingTemplate(undefined);
  };

  const handleBuilderCancel = (): void => {
    setIsBuilderOpen(false);
    setEditingTemplate(undefined);
  };

  const handleDelete = async (): Promise<void> => {
    if (deleteConfirmId === null) return;
    await executeDelete({ templateId: deleteConfirmId });
  };

  return {
    templates,
    isLoading,
    loadError,
    loadTemplates,
    editingTemplate,
    isBuilderOpen,
    setIsBuilderOpen,
    deleteConfirmId,
    setDeleteConfirmId,
    expandedId,
    setExpandedId,
    isDeleting,
    handleCreate,
    handleEdit,
    handleBuilderSave,
    handleBuilderCancel,
    handleDelete,
  };
}
