"use client";

import type React from "react";
import { FileText, Plus } from "lucide-react";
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
import { useTranslations } from "next-intl";
import { TemplateBuilder } from "../template-builder";
import { useTemplateManager } from "./use-template-manager";
import { TemplateList } from "./template-list";
import { DeleteConfirmDialog } from "./delete-confirm-dialog";

interface TemplateManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationId?: string;
}

export function TemplateManagerDialog({
  open,
  onOpenChange,
  locationId,
}: TemplateManagerDialogProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  const {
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
  } = useTemplateManager({ open, locationId });

  return (
    <>
      {/* Template List Dialog */}
      <Dialog open={open && !isBuilderOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col bg-ui-2 border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-info" />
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

            <TemplateList
              templates={templates}
              isLoading={isLoading}
              loadError={loadError}
              expandedId={expandedId}
              onToggleExpand={(id) =>
                setExpandedId(id === expandedId ? null : id)
              }
              onEdit={handleEdit}
              onDelete={setDeleteConfirmId}
              onRetry={() => void loadTemplates()}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Visual Builder Sheet */}
      <Sheet open={isBuilderOpen} onOpenChange={setIsBuilderOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-full p-0 flex flex-col bg-ui-2 border-s border-border"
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
      <DeleteConfirmDialog
        open={deleteConfirmId !== null}
        onOpenChange={(dialogOpen) => {
          if (!dialogOpen) setDeleteConfirmId(null);
        }}
        onConfirm={() => void handleDelete()}
        isDeleting={isDeleting}
      />
    </>
  );
}
