"use client";

import { useTranslations } from "next-intl";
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
import { Loader2 } from "lucide-react";
import type { MediaRow } from "./types";

interface DeleteDialogProps {
  item: MediaRow | null;
  isOpen: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteDialog({
  item,
  isOpen,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteDialogProps): React.JSX.Element {
  const t = useTranslations("media_tab");

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("delete_confirm_title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("delete_confirm_desc")}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="gap-2 sm:gap-0">
          <AlertDialogCancel disabled={isDeleting} onClick={onClose}>
            {t("cancel")}
          </AlertDialogCancel>

          <AlertDialogAction
            variant="destructive"
            disabled={isDeleting || !item}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
          >
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isDeleting ? t("deleting") : t("delete_button")}</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
