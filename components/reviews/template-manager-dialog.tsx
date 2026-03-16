"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Plus,
  Pencil,
  Trash2,
  Star,
  ChevronDown,
  ChevronUp,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  getReviewTemplatesAction,
  deleteReviewTemplateAction,
} from "@/app/actions/review-templates";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { TemplateBuilder } from "./template-builder";
import type { ReviewTemplate, TemplateContent } from "@/lib/db/schema";
import type { TargetSentiment } from "@/lib/validations/review-templates";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TYPES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

interface TemplateManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationId?: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// HELPERS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function getContentPreview(content: TemplateContent): string {
  if (content.en !== undefined && content.en.length > 0) {
    return content.en[0];
  }
  if (content.ar !== undefined && content.ar.length > 0) {
    return content.ar[0];
  }
  if (content.ru !== undefined && content.ru.length > 0) {
    return content.ru[0];
  }
  return "";
}

function countSpintax(content: TemplateContent): number {
  let count = 0;
  const check = (text: string): number => {
    const matches = text.match(/\{[^{}]+\|[^{}]+\}/g);
    return matches ? matches.length : 0;
  };

  if (content.en) count += content.en.reduce((sum, v) => sum + check(v), 0);
  if (content.ar) count += content.ar.reduce((sum, v) => sum + check(v), 0);
  if (content.ru) count += content.ru.reduce((sum, v) => sum + check(v), 0);

  return count;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// COMPONENT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export function TemplateManagerDialog({
  open,
  onOpenChange,
  locationId,
}: TemplateManagerDialogProps): React.JSX.Element {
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
        prev.map((t) => (t.id === template.id ? template : t)),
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

  const getRatingBadge = (min: number, max: number): React.JSX.Element => {
    if (min === 1 && max === 5) {
      return (
        <Badge variant="outline" className="text-xs">
          {t("all_ratings")}
        </Badge>
      );
    }
    if (min === max) {
      return (
        <Badge variant="outline" className="text-xs gap-1">
          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
          {min}
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-xs gap-1">
        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
        {min}-{max}
      </Badge>
    );
  };

  const getSentimentBadge = (
    sentiment: TargetSentiment,
  ): React.JSX.Element | null => {
    if (sentiment === "all") return null;

    const colorMap: Record<string, string> = {
      positive:
        "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
      neutral:
        "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300",
      negative: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    };

    return (
      <Badge variant="outline" className={cn("text-xs", colorMap[sentiment])}>
        {t(`sentiment_${sentiment}`)}
      </Badge>
    );
  };

  return (
    <>
      {/* Template List Dialog */}
      <Dialog open={open && !isBuilderOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col bg-zinc-900 border-orange-500">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              {t("manage_templates")}
            </DialogTitle>
            <DialogDescription>{t("manage_templates_desc")}</DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="pb-4">
              <Button onClick={handleCreate} className="w-full gap-2">
                <Plus className="h-4 w-4" />
                {t("create_template")}
              </Button>
            </div>

            <ScrollArea className="flex-1">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : loadError ? (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertCircle className="h-12 w-12 mx-auto mb-3 text-amber-500" />
                  <p>{t("load_templates_failed")}</p>
                  <p className="text-sm">{t("load_templates_failed_desc")}</p>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4"
                    onClick={() => void loadTemplates()}
                  >
                    {t("retry")}
                  </Button>
                </div>
              ) : templates.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>{t("no_templates")}</p>
                  <p className="text-sm">{t("no_templates_hint")}</p>
                </div>
              ) : (
                <div className="space-y-2 pr-4">
                  {templates.map((template) => {
                    const content = template.content as TemplateContent;
                    const preview = getContentPreview(content);
                    const spintaxCount = countSpintax(content);

                    return (
                      <div
                        key={template.id}
                        className={cn(
                          "rounded-lg border border-orange-500/50 bg-zinc-900/60 p-3 transition-colors",
                          template.isActive !== true && "opacity-50",
                          expandedId === template.id && "bg-orange-500/5",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className="flex-1 cursor-pointer"
                            onClick={() =>
                              setExpandedId(
                                expandedId === template.id ? null : template.id,
                              )
                            }
                          >
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium">
                                {template.name}
                              </span>
                              {template.isDefault === true && (
                                <Badge
                                  variant="secondary"
                                  className="text-xs bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                                >
                                  {t("default")}
                                </Badge>
                              )}
                              {template.isActive !== true && (
                                <Badge variant="outline" className="text-xs">
                                  {t("inactive")}
                                </Badge>
                              )}
                              {spintaxCount > 0 && (
                                <Badge
                                  variant="secondary"
                                  className="text-xs gap-1"
                                >
                                  <Sparkles className="h-3 w-3" />
                                  {spintaxCount}
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              {getRatingBadge(
                                template.minRating,
                                template.maxRating,
                              )}
                              {getSentimentBadge(
                                template.targetSentiment as TargetSentiment,
                              )}
                              <span className="text-xs text-muted-foreground">
                                {t("used_times", {
                                  count: template.usageCount,
                                })}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleEdit(template)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => setDeleteConfirmId(template.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() =>
                                setExpandedId(
                                  expandedId === template.id
                                    ? null
                                    : template.id,
                                )
                              }
                            >
                              {expandedId === template.id ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>

                        {expandedId === template.id && (
                          <>
                            <Separator className="my-3" />
                            <div className="space-y-2">
                              {template.description !== null &&
                                template.description.length > 0 && (
                                  <p className="text-sm text-muted-foreground">
                                    {template.description}
                                  </p>
                                )}
                              <div className="rounded border border-orange-500/30 bg-muted/50 p-3 text-sm whitespace-pre-wrap">
                                {preview.length > 200
                                  ? `${preview.slice(0, 200)}...`
                                  : preview}
                              </div>
                              {((content.en?.length ?? 0) > 1 ||
                                (content.ar?.length ?? 0) > 1 ||
                                (content.ru?.length ?? 0) > 1) && (
                                <p className="text-xs text-muted-foreground">
                                  {t("variants_count", {
                                    en: content.en?.length ?? 0,
                                    ar: content.ar?.length ?? 0,
                                  })}
                                </p>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      {/* Visual Builder Sheet */}
      <Sheet open={isBuilderOpen} onOpenChange={setIsBuilderOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-full p-0 flex flex-col bg-zinc-900 border-l border-orange-500"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>
              {editingTemplate ? t("edit_template") : t("create_template")}
            </SheetTitle>
          </SheetHeader>
          <TemplateBuilder
            template={editingTemplate}
            locationId={locationId}
            onSave={handleBuilderSave}
            onCancel={handleBuilderCancel}
          />
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation */}
      <AlertDialog
        open={deleteConfirmId !== null}
        onOpenChange={(dialogOpen) => {
          if (!dialogOpen) setDeleteConfirmId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("delete_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("delete_confirm_desc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleDelete()}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? t("deleting") : t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
