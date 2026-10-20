"use client";

import { Save, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAttrTranslations } from "./use-attr-translations";

interface AttributesStickySaveBarProps {
  unsavedCount: number;
  isSaving: boolean;
  disabled?: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

export function AttributesStickySaveBar({
  unsavedCount,
  isSaving,
  disabled = false,
  onSave,
  onDiscard,
}: AttributesStickySaveBarProps): React.JSX.Element | null {
  const t = useAttrTranslations();

  if (unsavedCount <= 0) {
    return null;
  }

  const unsavedText =
    unsavedCount === 1
      ? t("unsaved_changes", { count: unsavedCount })
      : t("unsaved_changes_plural", { count: unsavedCount });

  return (
    <div className="sticky bottom-4 z-40 mx-auto max-w-4xl p-3 sm:p-4 rounded-2xl bg-zinc-900/95 backdrop-blur-md border border-border shadow-2xl flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 duration-200">
      {/* Change count indicator */}
      <div className="flex items-center gap-2">
        <div className="h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
        <span className="text-sm font-medium text-white">{unsavedText}</span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 ms-auto">
        {/* Discard with confirmation */}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSaving}
              className="border-zinc-700 hover:bg-zinc-800 text-zinc-300 gap-1.5"
            >
              <X className="h-4 w-4" />
              <span>{t("discard")}</span>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="bg-zinc-900 border-border">
            <AlertDialogHeader>
              <AlertDialogTitle>{t("discard_dialog_title")}</AlertDialogTitle>
              <AlertDialogDescription className="text-zinc-400">
                {t("discard_dialog_desc")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-zinc-700 text-zinc-300">
                {t("cancel")}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={onDiscard}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                {t("confirm_discard")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Save button */}
        <Button
          type="button"
          size="sm"
          disabled={disabled || isSaving}
          onClick={onSave}
          className="bg-primary text-black hover:bg-primary/90 font-medium gap-1.5 min-w-[90px]"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t("saving")}</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>{t("save")}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
