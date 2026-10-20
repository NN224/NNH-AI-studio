"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/hide-keyword-dialog.tsx
// Confirmation dialog for hiding a search keyword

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

interface HideKeywordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  keywordName: string;
  onConfirm: () => void;
  t: (key: string, options?: Record<string, unknown>) => string;
}

export function HideKeywordDialog({
  open,
  onOpenChange,
  keywordName,
  onConfirm,
  t,
}: HideKeywordDialogProps): React.JSX.Element {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("hide_keyword_title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("hide_keyword_confirm", { keyword: keywordName })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            {t("hide")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
