"use client";

import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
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

interface FaqDeleteDialogProps {
  open: boolean;
  isDeleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function FaqDeleteDialog({
  open,
  isDeleting,
  onOpenChange,
  onConfirm,
}: FaqDeleteDialogProps): React.JSX.Element {
  const t = useTranslations("brandDna");

  const deleteDialogTitle = t.has("dialog_delete_faq_title")
    ? t("dialog_delete_faq_title")
    : "Delete FAQ Entry";

  const deleteDialogConfirm = t.has("dialog_delete_faq_confirm")
    ? t("dialog_delete_faq_confirm")
    : "Delete";

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="border-border">
        <AlertDialogHeader>
          <AlertDialogTitle>{deleteDialogTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("confirm_delete_faq")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isDeleting}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting && <Loader2 className="size-4 animate-spin me-2" />}
            {deleteDialogConfirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
