"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Plus,
  Pencil,
  Trash2,
  Star,
  Check,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  CustomSelectContent as SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  createReviewTemplateAction,
  updateReviewTemplateAction,
  deleteReviewTemplateAction,
} from "@/app/actions/review-templates";
import { TEMPLATE_VARIABLES } from "@/lib/utils/template-variables";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { ReviewTemplate } from "@/lib/db/schema";

interface TemplateManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationId?: string;
}

type TemplateFormData = {
  name: string;
  description: string;
  ratingMin: number;
  ratingMax: number;
  content: string;
  isDefault: boolean;
};

const defaultFormData: TemplateFormData = {
  name: "",
  description: "",
  ratingMin: 1,
  ratingMax: 5,
  content: "",
  isDefault: false,
};

export function TemplateManagerDialog({
  open,
  onOpenChange,
  locationId,
}: TemplateManagerDialogProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  // State
  const [templates, setTemplates] = useState<ReviewTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState<TemplateFormData>(defaultFormData);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Server Actions
  const { execute: executeCreate, isPending: isCreatingTemplate } =
    useServerAction(createReviewTemplateAction, {
      showSuccessToast: false,
      showErrorToast: true,
      onSuccess: (data) => {
        if (data !== undefined && data.template !== undefined) {
          setTemplates((prev) => [data.template, ...prev]);
          toast.success(t("template_created"));
          resetForm();
        }
      },
    });

  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateReviewTemplateAction,
    {
      showSuccessToast: false,
      showErrorToast: true,
      onSuccess: (data) => {
        if (data !== undefined && data.template !== undefined) {
          setTemplates((prev) =>
            prev.map((tmpl) =>
              tmpl.id === data.template.id ? data.template : tmpl,
            ),
          );
          toast.success(t("template_updated"));
          resetForm();
        }
      },
    },
  );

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
    const result = await getReviewTemplatesAction({
      locationId,
      activeOnly: false,
    });
    if (result.success === true && result.data !== undefined) {
      setTemplates(result.data.templates);
    }
    setIsLoading(false);
  }, [locationId]);

  useEffect(() => {
    if (open) {
      void loadTemplates();
    }
  }, [open, loadTemplates]);

  // Form handlers
  const resetForm = (): void => {
    setFormData(defaultFormData);
    setEditingId(null);
    setIsCreating(false);
  };

  const handleEdit = (template: ReviewTemplate): void => {
    setFormData({
      name: template.name,
      description: template.description ?? "",
      ratingMin: template.ratingMin,
      ratingMax: template.ratingMax,
      content: template.content,
      isDefault: template.isDefault,
    });
    setEditingId(template.id);
    setIsCreating(false);
  };

  const handleCreate = (): void => {
    setFormData(defaultFormData);
    setEditingId(null);
    setIsCreating(true);
  };

  const handleSave = async (): Promise<void> => {
    if (formData.name.trim().length === 0) {
      toast.error(t("name_required"));
      return;
    }
    if (formData.content.trim().length === 0) {
      toast.error(t("content_required"));
      return;
    }
    if (formData.ratingMin > formData.ratingMax) {
      toast.error(t("invalid_rating_range"));
      return;
    }

    if (editingId !== null) {
      await executeUpdate({
        templateId: editingId,
        ...formData,
      });
    } else {
      await executeCreate({
        locationId,
        ...formData,
      });
    }
  };

  const handleDelete = async (): Promise<void> => {
    if (deleteConfirmId === null) return;
    await executeDelete({ templateId: deleteConfirmId });
  };

  const insertVariable = (variable: string): void => {
    setFormData((prev) => ({
      ...prev,
      content: prev.content + variable,
    }));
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
        <Badge variant="outline" className="text-xs">
          <Star className="h-3 w-3 mr-1 fill-yellow-400 text-yellow-400" />
          {min}
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-xs">
        <Star className="h-3 w-3 mr-1 fill-yellow-400 text-yellow-400" />
        {min}-{max}
      </Badge>
    );
  };

  const isFormMode = isCreating || editingId !== null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              {t("manage_templates")}
            </DialogTitle>
            <DialogDescription>{t("manage_templates_desc")}</DialogDescription>
          </DialogHeader>

          {isFormMode ? (
            // Create/Edit Form
            <div className="flex-1 overflow-y-auto space-y-4 py-4">
              <div className="space-y-4">
                {/* Name */}
                <div className="space-y-2">
                  <Label htmlFor="name">{t("template_name")}</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder={t("template_name_placeholder")}
                    maxLength={100}
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">{t("description")}</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder={t("description_placeholder")}
                    maxLength={500}
                  />
                </div>

                {/* Rating Range */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t("rating_min")}</Label>
                    <Select
                      value={String(formData.ratingMin)}
                      onValueChange={(v) =>
                        setFormData((prev) => ({
                          ...prev,
                          ratingMin: Number(v),
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {"⭐".repeat(n)} ({n})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t("rating_max")}</Label>
                    <Select
                      value={String(formData.ratingMax)}
                      onValueChange={(v) =>
                        setFormData((prev) => ({
                          ...prev,
                          ratingMax: Number(v),
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {"⭐".repeat(n)} ({n})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Content */}
                <div className="space-y-2">
                  <Label htmlFor="content">{t("template_content")}</Label>
                  <Textarea
                    id="content"
                    value={formData.content}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        content: e.target.value,
                      }))
                    }
                    placeholder={t("content_placeholder")}
                    className="min-h-[120px]"
                    maxLength={4096}
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {formData.content.length}/4096 {t("characters")}
                    </span>
                  </div>
                </div>

                {/* Variables */}
                <div className="space-y-2">
                  <Label>{t("available_variables")}</Label>
                  <div className="flex flex-wrap gap-2">
                    {TEMPLATE_VARIABLES.map((v) => (
                      <Button
                        key={v.key}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => insertVariable(v.key)}
                        className="text-xs"
                      >
                        {v.key}
                      </Button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("variables_hint")}
                  </p>
                </div>

                {/* Default Toggle */}
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <Label>{t("set_as_default")}</Label>
                    <p className="text-xs text-muted-foreground">
                      {t("default_hint")}
                    </p>
                  </div>
                  <Switch
                    checked={formData.isDefault}
                    onCheckedChange={(checked) =>
                      setFormData((prev) => ({ ...prev, isDefault: checked }))
                    }
                  />
                </div>
              </div>

              <DialogFooter className="gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  disabled={isCreatingTemplate || isUpdating}
                >
                  <X className="h-4 w-4 mr-2" />
                  {t("cancel")}
                </Button>
                <Button
                  onClick={() => void handleSave()}
                  disabled={isCreatingTemplate || isUpdating}
                  isLoading={isCreatingTemplate || isUpdating}
                  loadingText={
                    editingId !== null ? t("updating") : t("creating")
                  }
                >
                  <Check className="h-4 w-4 mr-2" />
                  {editingId !== null ? t("update") : t("create")}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            // Template List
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
                ) : templates.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>{t("no_templates")}</p>
                    <p className="text-sm">{t("no_templates_hint")}</p>
                  </div>
                ) : (
                  <div className="space-y-2 pr-4">
                    {templates.map((template) => (
                      <div
                        key={template.id}
                        className={cn(
                          "rounded-lg border p-3 transition-colors",
                          template.isActive !== true && "opacity-50",
                          expandedId === template.id && "bg-muted/50",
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
                            <div className="flex items-center gap-2">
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
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              {getRatingBadge(
                                template.ratingMin,
                                template.ratingMax,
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
                              <div className="rounded bg-muted/50 p-3 text-sm whitespace-pre-wrap">
                                {template.content}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={deleteConfirmId !== null}
        onOpenChange={(dialogOpen) => {
          if (dialogOpen !== true) {
            setDeleteConfirmId(null);
          }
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
